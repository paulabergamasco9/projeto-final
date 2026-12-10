module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...(config.extra || {}),
    supabaseUrl:
      process.env.SUPABASE_URL ||
      process.env.EXPO_PUBLIC_SUPABASE_URL ||
      '',
    supabasePublishableKey:
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
      '',
  },
});
