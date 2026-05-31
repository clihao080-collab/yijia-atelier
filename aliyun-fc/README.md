# Alibaba Cloud enquiry function

This folder contains the HTTP function used by the website enquiry form.

## Deploy

1. Enable Alibaba Cloud DirectMail.
2. Add and verify `notify.yijia-atelier.com` as a sending domain.
3. Create `inquiry@notify.yijia-atelier.com` as a sending address and create an SMTP password.
4. Create a Function Compute Web function using the Python 3.10 runtime.
5. Upload the deployment ZIP.
6. Configure the environment variables listed in `.env.example`.
7. Create a public HTTPS Function URL or HTTP trigger.
8. Copy that HTTPS URL into `ENQUIRY_ENDPOINT` near the top of the website `app.js`.
9. Redeploy the website.

## Web function settings

Use:

```text
Startup command: python3 app.py
Listening port: 9000
```

The website sends JSON using `POST`. The web function sends an email notification to `hello@yijia-atelier.com` and sets the buyer's email as the reply-to address.
