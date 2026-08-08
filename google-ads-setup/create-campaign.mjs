#!/usr/bin/env node
/**
 * Cria campanha Search Smart House a partir de campaign-plan.json
 * Requer env: GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_CLIENT_ID,
 * GOOGLE_ADS_CLIENT_SECRET, GOOGLE_ADS_REFRESH_TOKEN, GOOGLE_ADS_CUSTOMER_ID
 * Opcional: GOOGLE_ADS_LOGIN_CUSTOMER_ID, DAILY_BUDGET_MICROS, CAMPAIGN_STATUS
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleAdsApi, enums, ResourceNames } from "google-ads-api";

const __dir = dirname(fileURLToPath(import.meta.url));
const plan = JSON.parse(readFileSync(resolve(__dir, "campaign-plan.json"), "utf8"));

function req(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Falta variável de ambiente: ${name}`);
  return v.trim();
}

function digits(id) {
  return String(id).replace(/\D/g, "");
}

function matchType(m) {
  const map = {
    EXACT: enums.KeywordMatchType.EXACT,
    PHRASE: enums.KeywordMatchType.PHRASE,
    BROAD: enums.KeywordMatchType.BROAD,
  };
  return map[m] ?? enums.KeywordMatchType.PHRASE;
}

async function main() {
  const developer_token = req("GOOGLE_ADS_DEVELOPER_TOKEN");
  const client_id = req("GOOGLE_ADS_CLIENT_ID");
  const client_secret = req("GOOGLE_ADS_CLIENT_SECRET");
  const refresh_token = req("GOOGLE_ADS_REFRESH_TOKEN");
  const customerId = digits(req("GOOGLE_ADS_CUSTOMER_ID"));
  const loginCustomerId = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID
    ? digits(process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID)
    : undefined;

  const dailyBudgetMicros = Number(
    process.env.DAILY_BUDGET_MICROS || "10000000"
  ); // default 10.00 na moeda da conta
  const statusName = (process.env.CAMPAIGN_STATUS || "PAUSED").toUpperCase();
  const campaignStatus =
    statusName === "ENABLED"
      ? enums.CampaignStatus.ENABLED
      : enums.CampaignStatus.PAUSED;

  const api = new GoogleAdsApi({ client_id, client_secret, developer_token });
  const customer = api.Customer({
    customer_id: customerId,
    refresh_token,
    login_customer_id: loginCustomerId,
  });

  console.log("Conta:", customerId, "| status:", statusName, "| budget micros:", dailyBudgetMicros);

  const budgetResource = ResourceNames.campaignBudget(customerId, "-1");
  const campaignResource = ResourceNames.campaign(customerId, "-2");

  const budgetOp = {
    entity: "campaign_budget",
    operation: "create",
    resource: {
      resource_name: budgetResource,
      name: `${plan.campaign.name} Budget`,
      amount_micros: dailyBudgetMicros,
      delivery_method: enums.BudgetDeliveryMethod.STANDARD,
      explicitly_shared: false,
    },
  };

  const campaignOp = {
    entity: "campaign",
    operation: "create",
    resource: {
      resource_name: campaignResource,
      name: plan.campaign.name,
      status: campaignStatus,
      advertising_channel_type: enums.AdvertisingChannelType.SEARCH,
      campaign_budget: budgetResource,
      network_settings: {
        target_google_search: true,
        target_search_network: false,
        target_content_network: false,
      },
      contains_eu_political_advertising:
        enums.EuPoliticalAdvertisingStatus.DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING,
      maximize_clicks: {},
    },
  };

  const ops = [budgetOp, campaignOp];
  let tempId = -3;

  for (const group of plan.ad_groups) {
    const adGroupRn = ResourceNames.adGroup(customerId, String(tempId--));
    ops.push({
      entity: "ad_group",
      operation: "create",
      resource: {
        resource_name: adGroupRn,
        name: group.name,
        campaign: campaignResource,
        status: enums.AdGroupStatus.ENABLED,
        type: enums.AdGroupType.SEARCH_STANDARD,
        cpc_bid_micros: 1000000,
      },
    });

    for (const kw of group.keywords) {
      ops.push({
        entity: "ad_group_criterion",
        operation: "create",
        resource: {
          ad_group: adGroupRn,
          status: enums.AdGroupCriterionStatus.ENABLED,
          keyword: {
            text: kw.text,
            match_type: matchType(kw.match),
          },
        },
      });
    }

    ops.push({
      entity: "ad_group_ad",
      operation: "create",
      resource: {
        ad_group: adGroupRn,
        status: enums.AdGroupAdStatus.ENABLED,
        ad: {
          final_urls: [group.final_url],
          responsive_search_ad: {
            headlines: group.rsa.headlines.slice(0, 15).map((t) => ({ text: t })),
            descriptions: group.rsa.descriptions.slice(0, 4).map((t) => ({ text: t })),
          },
        },
      },
    });
  }

  for (const neg of plan.negative_keywords || []) {
    ops.push({
      entity: "campaign_criterion",
      operation: "create",
      resource: {
        campaign: campaignResource,
        negative: true,
        keyword: {
          text: neg,
          match_type: enums.KeywordMatchType.BROAD,
        },
      },
    });
  }

  console.log(`A enviar ${ops.length} operações...`);
  const result = await customer.mutateResources(ops);
  console.log("OK — campanha criada.");
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error("ERRO:", err?.message || err);
  if (err?.errors) console.error(JSON.stringify(err.errors, null, 2));
  process.exit(1);
});
