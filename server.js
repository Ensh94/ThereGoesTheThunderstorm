import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

const LOCATIONS = {
  lutynia: {
    id: 'lutynia',
    name: 'Lutynia',
    region: 'Wrocław County, Poland',
    latitude: 51.134984,
    longitude: 16.782583,
    timezone: 'Europe/Warsaw',
  },
  zerniki: {
    id: 'zerniki',
    name: 'Żerniki Wrocławskie',
    region: 'Wrocław County, Poland',
    latitude: 51.03276379609631,
    longitude: 17.05585598945618,
    timezone: 'Europe/Warsaw',
  },
};

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use('/public', express.static(path.join(__dirname, 'public')));

app.get('/api/locations', (_req, res) => {
  res.json(Object.values(LOCATIONS).map(({ id, name, region }) => ({ id, name, region })));
});

app.get('/api/weather', async (req, res) => {
  try {
    const locId = req.query.location;
    const location = LOCATIONS[locId] ?? LOCATIONS.lutynia;
    const { latitude, longitude, timezone } = location;

    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', latitude);
    url.searchParams.set('longitude', longitude);
    url.searchParams.set('timezone', timezone);
    url.searchParams.set('forecast_days', '7');
    url.searchParams.set(
      'current',
      [
        'temperature_2m',
        'apparent_temperature',
        'relative_humidity_2m',
        'weather_code',
        'wind_speed_10m',
        'wind_direction_10m',
        'precipitation',
        'is_day',
      ].join(',')
    );
    url.searchParams.set(
      'hourly',
      [
        'temperature_2m',
        'apparent_temperature',
        'relative_humidity_2m',
        'precipitation_probability',
        'precipitation',
        'weather_code',
        'wind_speed_10m',
      ].join(',')
    );
    url.searchParams.set(
      'daily',
      [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'precipitation_probability_max',
        'precipitation_sum',
        'wind_speed_10m_max',
        'sunrise',
        'sunset',
      ].join(',')
    );

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Open-Meteo error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    res.json({ location, ...data });
  } catch (err) {
    console.error('Weather fetch failed:', err.message);
    res.status(502).json({ error: 'Failed to fetch weather data', detail: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Weather app running at http://localhost:${PORT}`);
  console.log(`Locations: ${Object.values(LOCATIONS).map(l => l.name).join(', ')}`);
});
