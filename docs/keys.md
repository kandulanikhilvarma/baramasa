# Switching on the optional parts

Everything works without these. Add a key in Vercel under **Project, Settings, Environment Variables**, tick **Sensitive**, then redeploy. For local work put it in `.env.local`. Never commit a key or send it in a chat.

## Free AI key (Groq)

What it adds: help with messages the rules cannot read, and WhatsApp voice notes turned into text. Without it, chat still answers from the rules.

Why Groq: one key covers text and speech, and its [data page](https://console.groq.com/docs/your-data) says requests are not kept by default.

1. Open [console.groq.com](https://console.groq.com) and sign up.
2. Go to **Data Controls** in settings and turn on Zero Data Retention.
3. Open [API Keys](https://console.groq.com/keys), choose **Create API Key**, name it `baramasa`.
4. Copy it once. It is not shown again.
5. In Vercel add `AI_API_KEY` with that value and redeploy.
6. Test: open `/ask` and write something odd, such as "my nani is fasting and hates sesame".

The free plan has a small daily allowance. See your own figure on the [Limits page](https://console.groq.com/settings/limits). When it runs out, chat carries on with the rules.

Any service with the same API works: set `AI_BASE_URL`, `AI_MODEL` and `AI_VOICE_MODEL`.

## Razorpay test payments

Without keys, a button stands in for the bank.

1. In the [Razorpay dashboard](https://dashboard.razorpay.com) switch to **Test Mode**.
2. Under **Account & Settings, API Keys**, make a test key. It starts with `rzp_test_`. Live keys are refused by the code.
3. Under **Webhooks**, add `https://YOUR-SITE/api/razorpay`, choose the event `payment.captured`, and write your own long secret.
4. Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`, then redeploy.

## WhatsApp

1. In [Meta for Developers](https://developers.facebook.com) make a business app and add WhatsApp. Meta gives a test number.
2. Note the **Phone number ID**, a permanent access token, and the **App secret**.
3. Add `WHATSAPP_PHONE_ID`, `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET`, and a `WHATSAPP_VERIFY_TOKEN` you make up. Redeploy.
4. In the app's WhatsApp settings set the webhook to `https://YOUR-SITE/api/whatsapp` with the same verify token, and subscribe to `messages`.

Replies wait on `/desk` as drafts. Nothing reaches a buyer until a person presses Send.
