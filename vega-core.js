const META_ACCESS_TOKEN = "EAAaERBZCHt14BTT2dtOqFZA0bJ1nz3aq5iN5183INZB3WhfTKd8QCKozkXP7LKZBZAVdCUqvLNWZBdjuKZCu2xAI5pn9hA1UTCf9k14mw56vYBhUMyqhwuCiwli6ZCpPQRZBc8rDpG4K9XT9Xd8t0zmDgKUyEnXEalpnc1ogJCF2rPXuJyspUzhYI86r30D1wZDZD";
const PHONE_NUMBER_ID = "1559844923869910";
const TEMPLATE_NAME = "vegadrop_otp";
const TEMPLATE_LANG = "en";
const OTP_EXPIRY_SECONDS = 300;

function doGet(e) {
  try {
    return handleRequest((e && e.parameter) || {});
  } catch (err) {
    return jsonOut({ success: false, ok: false, message: "Server Error: " + err.toString() });
  }
}

function doPost(e) {
  try {
    let body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      body = e.parameter;
    }
    return handleRequest(body);
  } catch (err) {
    return jsonOut({ success: false, ok: false, message: "Post Error: " + err.toString() });
  }
}

function handleRequest(data) {
  const action = String(data.action || "send").toLowerCase().trim();
  const rawPhone = String(data.phone || "").trim();
  const email = String(data.email || "").trim().toLowerCase();
  const userOtp = String(data.otp || "").trim();

  const digits = rawPhone.replace(/\D/g, "").replace(/^0+/, "");
  const waNum = digits.length === 10 ? "91" + digits : digits;

  if (!waNum && !email) {
    return jsonOut({ success: false, ok: false, message: "ఫోన్ నంబర్ లేదా ఈమెయిల్ తప్పనిసరి." });
  }

  const cache = CacheService.getScriptCache();
  const cacheKey = "OTP_" + (waNum || email);

  if (action === "verify" || action === "verify_otp") {
    if (!userOtp) {
      return jsonOut({ success: false, ok: false, message: "OTP ఎంటర్ చేయండి." });
    }
    const savedOtp = cache.get(cacheKey);
    if (savedOtp && savedOtp === userOtp) {
      cache.remove(cacheKey);
      return jsonOut({ success: true, ok: true, message: "OTP విజయవంతంగా వెరిఫై అయింది." });
    } else {
      return jsonOut({ success: false, ok: false, message: "తప్పు OTP లేదా సమయం ముగిసింది." });
    }
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  cache.put(cacheKey, otp, OTP_EXPIRY_SECONDS);

  let waSent = false;
  let waError = null;
  let emailSent = false;
  let emailError = null;

  if (waNum) {
    const waResult = sendMetaWhatsAppOTP(waNum, otp);
    waSent = waResult.ok;
    waError = waResult.error;
  }

  if (email) {
    try {
      MailApp.sendEmail({
        to: email,
        subject: "Vega Drop Verification OTP: " + otp,
        body: "మీ Vega Drop లాగిన్ OTP కోడ్: " + otp + ". ఇది 5 నిమిషాల పాటు పనిచేస్తుంది."
      });
      emailSent = true;
    } catch (mailErr) {
      emailError = mailErr.toString();
      console.error("Email Error:", mailErr);
    }
  }

  if (waSent || emailSent) {
    return jsonOut({
      success: true,
      ok: true,
      message: "OTP పంపబడింది.",
      waSent: waSent,
      emailSent: emailSent
    });
  } else {
    return jsonOut({
      success: false,
      ok: false,
      message: "OTP పంపడం విఫలమైంది.",
      error: waError || emailError
    });
  }
}

function sendMetaWhatsAppOTP(waNum, otp) {
  try {
    const url = "https://graph.facebook.com/v21.0/" + PHONE_NUMBER_ID + "/messages";
    const payload = {
      messaging_product: "whatsapp",
      to: waNum,
      type: "template",
      template: {
        name: TEMPLATE_NAME,
        language: { code: TEMPLATE_LANG },
        components: [
          {
            type: "body",
            parameters: [{ type: "text", text: otp }]
          },
          {
            type: "button",
            sub_type: "url",
            index: "0",
            parameters: [{ type: "text", text: otp }]
          }
        ]
      }
    };

    const options = {
      method: "post",
      contentType: "application/json",
      headers: {
        Authorization: "Bearer " + META_ACCESS_TOKEN
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    const response = UrlFetchApp.fetch(url, options);
    const code = response.getResponseCode();
    const resText = response.getContentText();
    const parsed = JSON.parse(resText);

    if (code >= 200 && code < 300) {
      return { ok: true };
    } else {
      return { ok: false, error: parsed.error || resText };
    }
  } catch (err) {
    return { ok: false, error: err.toString() };
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function testPermissions() {
  MailApp.getRemainingDailyQuota();
  UrlFetchApp.fetch("https://www.google.com");
}
