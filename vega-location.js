<!DOCTYPE html>
<html lang="te">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Zero-Cost Location & Full Address Picker</title>

  <!-- Leaflet CSS (No API Key Required) -->
  <link
    rel="stylesheet"
    href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
  />

  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 0;
      padding: 16px;
      background: #f5f7fa;
      color: #1f2937;
    }
    .container {
      max-width: 720px;
      margin: 0 auto;
      background: #ffffff;
      padding: 20px;
      border-radius: 10px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.08);
    }
    h2 {
      margin-top: 0;
      font-size: 20px;
    }
    #map {
      height: 320px;
      width: 100%;
      border-radius: 8px;
      margin-bottom: 12px;
      border: 1px solid #cbd5e1;
    }
    .btn-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    button {
      padding: 10px 14px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
    }
    .btn-primary {
      background: #2563eb;
      color: #fff;
    }
    .btn-secondary {
      background: #e2e8f0;
      color: #0f172a;
    }
    .btn-success {
      background: #16a34a;
      color: #fff;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 600px) {
      .grid { grid-template-columns: 1fr; }
    }
    .field {
      margin-bottom: 12px;
    }
    label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 4px;
    }
    input, textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 9px 10px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 14px;
    }
    .status {
      font-size: 13px;
      color: #475569;
      margin-bottom: 10px;
      min-height: 18px;
    }
    .summary-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 12px;
      border-radius: 8px;
      margin-top: 14px;
      font-size: 14px;
    }
    .summary-box a {
      color: #2563eb;
      word-break: break-all;
    }
  </style>
</head>
<body>
  <div class="container">
    <h2>లొకేషన్ పిన్ & పూర్తి అడ్రస్</h2>

    <div class="btn-row">
      <button type="button" class="btn-primary" onclick="locateMe()">
        నా ప్రస్తుత లొకేషన్ తీసుకోండి (GPS)
      </button>
      <button type="button" class="btn-secondary" onclick="fetchAddressFromPin()">
        పిన్ బట్టి అడ్రస్ రిఫ్రెష్ చేయండి
      </button>
    </div>

    <div id="status" class="status">మ్యాప్‌లో పిన్‌ను డ్రాగ్ చేసి మీ ఖచ్చితమైన స్థానం ఎంచుకోండి.</div>
    <div id="map"></div>

    <form id="addressForm" onsubmit="saveOrderLocation(event)">
      <div class="grid">
        <div class="field">
          <label for="doorNo">డోర్ నంబర్ / ఫ్లాట్ / బిల్డింగ్ *</label>
          <input type="text" id="doorNo" placeholder="ఉదా: Flat 202, Sai Nilayam" required />
        </div>
        <div class="field">
          <label for="landmark">ల్యాండ్‌మార్క్ (గుర్తు) *</label>
          <input type="text" id="landmark" placeholder="ఉదా: మెయిన్ రోడ్ ఆపోజిట్, బేకరీ పక్కన" required />
        </div>
      </div>

      <div class="field">
        <label for="autoAddress">ఆటో-ఫిల్ అడ్రస్ (అవసరమైతే సరిచేసుకోవచ్చు) *</label>
        <textarea id="autoAddress" rows="2" placeholder="మ్యాప్ పిన్ కదిపితే అడ్రస్ ఇక్కడ వస్తుంది..." required></textarea>
      </div>

      <div class="grid">
        <div class="field">
          <label for="lat">Latitude</label>
          <input type="text" id="lat" readonly />
        </div>
        <div class="field">
          <label for="lng">Longitude</label>
          <input type="text" id="lng" readonly />
        </div>
      </div>

      <button type="submit" class="btn-success">అడ్రస్ & లొకేషన్ సేవ్ చేయండి</button>
    </form>

    <div id="output" class="summary-box" style="display:none;"></div>
  </div>

  <!-- Leaflet JS -->
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

  <script>
    // ప్రారంభ లొకేషన్ (విజయవాడ / ప్రసాదంపాడు పరిసరాలు)
    const defaultLat = 16.5193;
    const defaultLng = 80.6696;

    const map = L.map("map").setView([defaultLat, defaultLng], 15);

    // ఉచిత OpenStreetMap టైల్స్
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);

    // డ్రాగ్ చేయగలిగే పిన్
    const marker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);

    // Nominatim rate-limit (1 req/sec) కోసం debounce టైమర్
    let geocodeTimer = null;
    const addressCache = new Map();

    function setStatus(msg) {
      document.getElementById("status").textContent = msg;
    }

    function updateLatLngInputs(lat, lng) {
      document.getElementById("lat").value = Number(lat).toFixed(6);
      document.getElementById("lng").value = Number(lng).toFixed(6);
    }

    // Reverse Geocoding: Lat/Lng నుండి అడ్రస్ తీసుకురావడం
    async function fetchAddressFromPin() {
      const lat = Number(document.getElementById("lat").value);
      const lng = Number(document.getElementById("lng").value);
      if (!lat || !lng) return;

      const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
      if (addressCache.has(cacheKey)) {
        document.getElementById("autoAddress").value = addressCache.get(cacheKey);
        setStatus("క్యాష్ నుండి అడ్రస్ లోడ్ అయింది.");
        return;
      }

      setStatus("పిన్ ఉన్న చోటు అడ్రస్ తీసుకుంటోంది...");
      try {
        // Nominatim పబ్లిక్ సర్వర్ కోసం accept-language మరియు స్పష్టమైన వివరాలు
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
        const res = await fetch(url, {
          headers: {
            "Accept": "application/json"
          }
        });
        if (!res.ok) throw new Error("Nominatim response not ok");

        const data = await res.json();
        const addr = data.address || {};

        // చిన్న వీధులు/ఏరియాలు స్పష్టంగా కనిపించేలా అడ్రస్ పేర్చడం
        const parts = [
          addr.road || addr.pedestrian || addr.footway,
          addr.neighbourhood || addr.suburb || addr.residential,
          addr.village || addr.town || addr.city || addr.state_district,
          addr.state,
          addr.postcode
        ].filter(Boolean);

        const formattedAddress = parts.length > 0
          ? parts.join(", ")
          : (data.display_name || "");

        if (formattedAddress) {
          document.getElementById("autoAddress").value = formattedAddress;
          addressCache.set(cacheKey, formattedAddress);
          setStatus("అడ్రస్ ఆటో-ఫిల్ అయింది. డోర్ నంబర్ & ల్యాండ్‌మార్క్ చెక్ చేయండి.");
        } else {
          setStatus("ఆటో అడ్రస్ దొరకలేదు — దయచేసి మీరే అడ్రస్ టైప్ చేయండి.");
        }
      } catch (err) {
        console.error(err);
        setStatus("నెట్‌వర్క్ లేదా లిమిట్ కారణంగా ఆటో అడ్రస్ రాలేదు — మీరే అడ్రస్ టైప్ చేయవచ్చు.");
      }
    }

    function scheduleReverseGeocode() {
      clearTimeout(geocodeTimer);
      geocodeTimer = setTimeout(fetchAddressFromPin, 700);
    }

    // పిన్ డ్రాగ్ చేసినప్పుడు
    marker.on("dragend", function () {
      const pos = marker.getLatLng();
      updateLatLngInputs(pos.lat, pos.lng);
      scheduleReverseGeocode();
    });

    // మ్యాప్‌పై ఎక్కడైనా క్లిక్ చేస్తే పిన్ అక్కడికి వెళ్తుంది
    map.on("click", function (e) {
      marker.setLatLng(e.latlng);
      updateLatLngInputs(e.latlng.lat, e.latlng.lng);
      scheduleReverseGeocode();
    });

    // బ్రౌజర్ ప్రస్తుత లొకేషన్ (High Accuracy)
    function locateMe() {
      if (!navigator.geolocation) {
        setStatus("ఈ బ్రౌజర్‌లో లొకేషన్ సపోర్ట్ లేదు.");
        return;
      }
      setStatus("మీ ప్రస్తుత లొకేషన్ తీసుకుంటోంది...");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          map.setView([latitude, longitude], 17);
          marker.setLatLng([latitude, longitude]);
          updateLatLngInputs(latitude, longitude);
          fetchAddressFromPin();
        },
        (err) => {
          setStatus("లొకేషన్ పర్మిషన్ ఇవ్వలేదు లేదా సిగ్నల్ తక్కువగా ఉంది. మ్యాప్‌లో పిన్ మూవ్ చేయండి.");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }

    // సేవ్ చేసిన డేటా & రైడర్‌కు పంపే వివరాలు
    function saveOrderLocation(e) {
      e.preventDefault();
      const doorNo = document.getElementById("doorNo").value.trim();
      const landmark = document.getElementById("landmark").value.trim();
      const autoAddress = document.getElementById("autoAddress").value.trim();
      const lat = document.getElementById("lat").value;
      const lng = document.getElementById("lng").value;

      const googleMapsLink = `https://www.google.com/maps?q=${lat},${lng}`;
      const fullRiderAddress = `${doorNo}, ${autoAddress} (Landmark: ${landmark})`;

      // మీ Google Apps Script / Backend కి పంపడానికి సిద్ధమైన JSON payload
      const payload = {
        doorNo,
        landmark,
        address: autoAddress,
        fullRiderAddress,
        lat: Number(lat),
        lng: Number(lng),
        googleMapsLink
      };

      console.log("Saved Location Payload:", payload);

      const out = document.getElementById("output");
      out.style.display = "block";
      out.innerHTML = `
        <strong>రైడర్‌కు వెళ్లే పూర్తి వివరాలు:</strong><br/>
        <b>అడ్రస్:</b> ${escapeHtml(fullRiderAddress)}<br/>
        <b>Coordinates:</b> ${lat}, ${lng}<br/>
        <b>Google Maps Link:</b> <a href="${googleMapsLink}" target="_blank" rel="noopener">${googleMapsLink}</a>
      `;
    }

    function escapeHtml(str) {
      return str.replace(/[&<>"']/g, (m) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[m]));
    }

    // Initial load
    updateLatLngInputs(defaultLat, defaultLng);
    fetchAddressFromPin();
  </script>
</body>
</html>
