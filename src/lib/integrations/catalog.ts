export type IntegrationCategory = "social" | "productivity" | "communication" | "storage";
export type IntegrationProvider = {
  id: string;
  name: string;
  category: IntegrationCategory;
  connection: "official_oauth" | "device_app";
  capabilities: string[];
  requirements: string;
  status: "catalog_only" | "device_only";
};

export const INTEGRATION_CATALOG: IntegrationProvider[] = [
  { id: "instagram", name: "Instagram", category: "social", connection: "official_oauth", capabilities: ["read_profile", "read_media", "prepare_post"], requirements: "Meta app review, approved permissions and an eligible professional account may be required.", status: "catalog_only" },
  { id: "facebook", name: "Facebook", category: "social", connection: "official_oauth", capabilities: ["read_pages", "prepare_page_post"], requirements: "Meta app review and Page permissions are required; personal-profile publishing is not generally available.", status: "catalog_only" },
  { id: "threads", name: "Threads", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_post"], requirements: "Meta Threads API access and approved scopes are required.", status: "catalog_only" },
  { id: "x", name: "X", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_post", "prepare_reply"], requirements: "X developer access, plan limits and approved OAuth scopes apply.", status: "catalog_only" },
  { id: "linkedin", name: "LinkedIn", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_post"], requirements: "LinkedIn product access and member or organisation permissions are required.", status: "catalog_only" },
  { id: "tiktok", name: "TikTok", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_video_post"], requirements: "TikTok developer approval and Content Posting API eligibility are required.", status: "catalog_only" },
  { id: "youtube", name: "YouTube", category: "social", connection: "official_oauth", capabilities: ["read_channel", "prepare_video_upload"], requirements: "Google OAuth consent and YouTube Data API quota apply.", status: "catalog_only" },
  { id: "reddit", name: "Reddit", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_post", "prepare_comment"], requirements: "Reddit OAuth, API access and rate limits apply.", status: "catalog_only" },
  { id: "discord", name: "Discord", category: "social", connection: "official_oauth", capabilities: ["read_servers", "prepare_message"], requirements: "A user-authorised OAuth connection and channel permissions are required.", status: "catalog_only" },
  { id: "mastodon", name: "Mastodon", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_post"], requirements: "The user must select and authorise their Mastodon server.", status: "catalog_only" },
  { id: "pinterest", name: "Pinterest", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_pin"], requirements: "Pinterest API access, approved scopes and account eligibility apply.", status: "catalog_only" },
  { id: "snapchat", name: "Snapchat", category: "social", connection: "official_oauth", capabilities: ["read_public_profile", "prepare_public_content"], requirements: "Snap developer access and Public Profile API eligibility apply; personal chat is not a general publishing API.", status: "catalog_only" },
  { id: "twitch", name: "Twitch", category: "social", connection: "official_oauth", capabilities: ["read_channel", "prepare_announcement"], requirements: "Twitch OAuth scopes and broadcaster or moderator permissions apply.", status: "catalog_only" },
  { id: "tumblr", name: "Tumblr", category: "social", connection: "official_oauth", capabilities: ["read_blog", "prepare_post"], requirements: "Tumblr API OAuth permissions and rate limits apply.", status: "catalog_only" },
  { id: "line", name: "LINE", category: "communication", connection: "official_oauth", capabilities: ["read_profile", "prepare_message"], requirements: "LINE Login and Messaging API require a configured provider channel; message recipients must be eligible.", status: "catalog_only" },
  { id: "wechat", name: "WeChat", category: "social", connection: "official_oauth", capabilities: ["read_official_account", "prepare_official_account_content"], requirements: "WeChat Open Platform or Official Account API access and account verification apply.", status: "catalog_only" },
  { id: "weibo", name: "Weibo", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_post"], requirements: "Weibo developer registration, OAuth and API permissions apply.", status: "catalog_only" },
  { id: "bluesky", name: "Bluesky", category: "social", connection: "official_oauth", capabilities: ["read_profile", "prepare_post", "prepare_reply"], requirements: "Use the supported OAuth flow; never ask users to paste an app password into Pulse.", status: "catalog_only" },
  { id: "whatsapp", name: "WhatsApp", category: "communication", connection: "device_app", capabilities: ["open_app", "prepare_message"], requirements: "Personal WhatsApp messaging is not exposed as a general public send API. Device interaction remains permission- and platform-limited.", status: "device_only" },
  { id: "telegram", name: "Telegram", category: "communication", connection: "official_oauth", capabilities: ["read_profile", "prepare_message"], requirements: "Bot API and user-account integrations are different products; supported actions depend on the authorised API.", status: "catalog_only" },
  { id: "slack", name: "Slack", category: "communication", connection: "official_oauth", capabilities: ["read_channels", "prepare_message"], requirements: "Workspace installation, scopes and admin approval may be required.", status: "catalog_only" },
  { id: "gmail", name: "Gmail", category: "productivity", connection: "official_oauth", capabilities: ["read_mail", "prepare_email"], requirements: "Google OAuth verification and restricted-scope requirements apply.", status: "catalog_only" },
  { id: "google-calendar", name: "Google Calendar", category: "productivity", connection: "official_oauth", capabilities: ["read_events", "prepare_event"], requirements: "Google OAuth scopes and consent requirements apply.", status: "catalog_only" },
  { id: "outlook", name: "Outlook", category: "productivity", connection: "official_oauth", capabilities: ["read_mail", "prepare_email"], requirements: "Microsoft Entra app registration and delegated permissions are required.", status: "catalog_only" },
  { id: "onedrive", name: "OneDrive", category: "storage", connection: "official_oauth", capabilities: ["list_files", "prepare_file_action"], requirements: "Microsoft Graph delegated permissions and consent apply.", status: "catalog_only" },
  { id: "dropbox", name: "Dropbox", category: "storage", connection: "official_oauth", capabilities: ["list_files", "prepare_file_action"], requirements: "Dropbox OAuth scopes and app review may apply.", status: "catalog_only" }
];

export function getIntegrationProvider(id: string): IntegrationProvider | undefined {
  return INTEGRATION_CATALOG.find(provider => provider.id === id);
}
