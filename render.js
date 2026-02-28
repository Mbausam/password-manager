/**
 * Server-side render for message/error pages.
 * Updated to match the new dark theme.
 */

function RenderMessage(Message, link, linkText) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/form-style.css">
  <title>Password Manager</title>
</head>
<body>
  <div class="main">
    <div class="logo-icon">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" width="28" height="28">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15l-4-4 1.41-1.41L11 14.17l5.59-5.59L18 10l-7 7z"/>
      </svg>
    </div>
    <h1>${Message}</h1>
    <a class="links" href="/${link}" style="margin-top:24px; display:inline-block;">${linkText}</a>
  </div>
</body>
</html>`
}

module.exports = RenderMessage;