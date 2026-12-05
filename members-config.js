/*
  MEMBER ACCOUNTS SETTINGS (v18)
  Fill in the two lines below once your Supabase project is set up (see the setup guide).
  While they are empty, the website works exactly like v17: no log-in button, no likes or comments.

  Where to find them in Supabase: Project Settings > API Keys (and Project Settings > General for the URL).
  - url: your Project URL, like "https://abcdefghijkl.supabase.co"
  - key: the "anon public" key (or the "publishable" key, starting sb_publishable_).
         This key is meant to be public, so it's safe here.
         NEVER put the "service_role" or "secret" key in this file.

  This file sits at the top of the site (not in js/) so browsers always pick up changes straight away.
*/
var MEMBERS = {
  url: "https://wmysctyhkvdyidjyyprc.supabase.co",
  key: "sb_publishable_eK95T9xC95mN0ClZtUq31A_9G1AYbVt",

  // Log-in buttons. Set one to false to hide it until you have switched it on in Supabase.
  providers: { google: false, discord: false },

  // Pop-up notifications (v20): the public half of the website's push key. The private half is the
  // VAPID_PRIVATE_KEY setting in Cloudflare. Leave this as it is.
  push: { publicKey: "BN9-ZAcZqeOwwLWWF7xf6qy-owE3Z8dpZmqII21AbG7pIKo_T3vASQpfWNM1fMFDj5JeCPg0odwoCmlFMmz6kww" },

  // Members must be at least this old.
  minAge: 13
};
