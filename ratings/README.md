# Sri Vinayaka customer ratings

Use a regular Gmail account controlled by the business. The spreadsheet stays private. Customers can submit a rating from one to five stars and an optional short comment without signing in. This uses the standard Google Apps Script service and is subject to [Google’s quotas](https://developers.google.com/apps-script/guides/services/quotas). There is no paid Google Workspace requirement.

## Set up once

1. Sign in to the business account and open [a new Google Sheet](https://sheets.new). Name it **Sri Vinayaka ratings**. Leave sharing set to **Restricted**. Use this file only for ratings.
2. Choose **Extensions → Apps Script**. Replace the starter code in **Code.gs** with the contents of [Code.gs](Code.gs). Save.
3. Choose **setupRatings** from the function list and click **Run** once. Review the permissions for your own script and authorize it. A tab called **Website ratings** will appear in the spreadsheet.
4. Choose **Deploy → New deployment → Select type → Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. This makes the submission form and approved ratings accessible without a login. Keep the sheet itself private. Click **Deploy**.
5. Copy the web app URL ending in **/exec**. Open it in a signed-out window. An empty sheet should return `{"count":0,"sum":0,"reviews":[]}`. Share only the /exec URL with the website maintainer. Keep your Google password, authorization codes and sheet link private.

## Connect the site

Set `RATINGS_URL` in [assets/js/reviews.js](../assets/js/reviews.js) to the /exec URL. Increment the reviews.js version in index.html and about.html, then publish both pages and the updated script to the client site. Check the website’s review dialog while signed out. It should explain publication and show **Share review**. The /dev/ copy has submissions disabled.

With an empty URL, the private Pageclip form stays active. With a URL, the public form sends to Apps Script only. Quote requests always use Pageclip. If sending fails, the email option is for private feedback.

## Moderate reviews

- New rows start as **Pending**. Use the status dropdown in column A. **Approved** ratings count toward the average. The site displays up to 12 recent approved comments alongside the existing testimonials. Ratings with no comment count too.
- Approve genuine feedback regardless of the score. Reject spam, duplicates, tests and comments with personal information. Approval is moderation, not proof of purchase. Anonymous submissions cannot establish one vote per customer.
- Keep old private reviews private. Never copy contact information or quotes into the ratings sheet. The site shows the average only once there is an approved website rating. Existing testimonials, Disqus comments and Google reviews are excluded.
- Reload the site after moderation. Allow up to two minutes for the cached feed to update. To hide a review, change its status back to **Pending** or **Rejected**. If a genuine comment is unsuitable for publication, clear the comment with the customer’s permission and approve the star rating alone.
- When updating the script, save and use **Deploy → Manage deployments → Edit → New version → Deploy** to retain the existing URL. If the website still shows private feedback, check that the client fork received the updated website files.
