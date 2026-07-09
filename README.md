<!doctype html>
<html lang="de">
<head>
  <!-- 1. Zeichensatz und Viewport (Müssen ganz oben stehen) -->
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#101828" />

  <!-- 2. PWA / Apple iOS Metadaten -->
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="Cardio App" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

  <!-- 3. Externe Ressourcen (Manifest und Stylesheet) -->
  <link rel="manifest" href="./manifest.webmanifest" />
  <link rel="stylesheet" href="./styles.css" />

  <!-- 4. Seitentitel -->
  <title>Cardio App</title>
</head>

<script src = "./app.js"></script>


  <script src="./app.js"></script>
  <script src="./db.js"></script>
  <script src="./charts.js"></script>
</body>
</html>


app.js circa zeile 500

return {
      ... part,
    [field]:  numericFields.includes(field) ? Number(value) : value
    }
