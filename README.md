# FlowGuard: Community Water & Flood Watch

## Sheet schema (created automatically by setup())
- Reports: id, createdAt, type, description, contact, lat, lng, imageId, status, urgency, reason, updatedAt
- TankerQueue: id, createdAt, name, area, size, phone, notes, lat, lng, status, updatedAt

Photos go to Google Drive, because a Sheet cell holds at most 50,000 characters and an 800px Base64 photo can exceed that.

## Deploy
1. Create a new Google Sheet, open Extensions > Apps Script, paste Code.gs, save.
2. Select the `setup` function, click Run, and allow the permissions.
3. Project Settings > Script Properties: add `ADMIN_PASSCODE` (long, 12+ characters).
   Optional: `GEMINI_API_KEY` (from Google AI Studio, free tier has limits) and `GEMINI_MODEL`.
4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the /exec URL.
5. Paste the URL into `API_URL` at the top of app.js.
6. Keep the logo at assets/flowguard-logo.png.
7. Push all files to a public GitHub repo, then Settings > Pages > Deploy from a branch > main / root.

After editing Code.gs: Deploy > Manage deployments > Edit > New version.

## Known limits
- Apps Script gives no visitor IP, so rate limiting can be bypassed by a determined spammer.
- Ten wrong passcodes lock admin for everyone for 15 minutes.
- Photos are viewable by anyone with the link. Tell users not to photograph faces or number plates.
- Google Workspace school or work accounts may block public sharing; use a personal Gmail.
