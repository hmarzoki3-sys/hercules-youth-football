// إعدادات Supabase ديال جمعية شباب هيركوليس
// من بعد ما تصايب مشروع Supabase:
// 1) حط Project URL في url
// 2) حط anon public key في anonKey
// هاد المفتاح anon مصمم يكون عمومي، والأمان كيجي من Row Level Security
// في supabase/schema.sql.
// تحذير: عمرك ما تحط هنا service_role key، حيت كيتجاوز الحماية كاملة.
window.HERCULES_SUPABASE = {
  url: "https://dfmqtbvqhltfkkfotiwu.supabase.co",
  anonKey: "sb_publishable_L5muPA1WemCNYgfbcQHjcQ_pHUAE0_K"
};
