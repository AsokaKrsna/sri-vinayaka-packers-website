# Set up quotes and ratings

Use the **regular @gmail.com account** where you want quote alerts. A free personal Google account works. There is no need to buy Google Workspace or create another login.

The setup creates a Google Form for private quote requests and a separate tab in your Google Sheet for customer ratings. Customers can use the website without signing in.

## One-time setup

1. Sign in to your usual Gmail account and open [a new Google Sheet](https://sheets.new). Name it **Sri Vinayaka ratings**. Keep sharing set to **Restricted**. If you already created a sheet for ratings, open that one.
2. Choose **Extensions → Apps Script**. Replace the contents of **Code.gs** with [Code.gs](Code.gs) and save. If you tried the earlier guide, replace the old script in the same project.
3. Select **setupWebsite** in the function list and click **Run** once. Review the permissions for your own script. It needs access to create and open the form, manage the ratings sheet, send you alerts and install the form trigger.
4. Check that the **Website ratings** tab appears and that you can find **Sri Vinayaka quote requests** in [Google Forms](https://forms.google.com). Keep form editing and responses private. The setup installs the email alert automatically.
5. In Apps Script select **Deploy → New deployment → Select type → Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Click **Deploy**. For an existing deployment, use **Deploy → Manage deployments → Edit → New version → Deploy**.
6. Copy the **Web app URL** ending in **/exec**. If the URL changes, send just that URL to the website maintainer. Keep your password, authorization codes, private sheet and form editor links to yourself.

## Check the connection

The site uses the same public Apps Script deployment for quotes and ratings. A deployment update using **Manage deployments → Edit → New version** keeps the URL unchanged.

- When switching deployments, update the form `action` for `#estimate` in `get-a-quote.html` and `#feedback` in both `index.html` and `about.html`. The reviews script uses this address to fetch approved ratings too. Run `python3 tests/site.py` to check that all three addresses match. Keep `/dev/` forms disabled with no action. The client’s fork must sync the changes for the custom domain to pick them up.
- While signed out, open the /exec URL. With no approved ratings it should return `{"count":0,"sum":0,"reviews":[]}`. This checks read access. A submission from the connected site checks write access.
- For an owner test, send one clearly labelled test quote from the main site. Check the green confirmation, one response in Google Forms and one notification in the owner’s Gmail. Send a test rating and confirm its status is Pending in **Website ratings**. Set that row to Rejected so it stays out of the public average.

## Receive quote alerts

- Open **Sri Vinayaka quote requests → Responses** to see each customer's details. Each email links to this private view. The script sends the alert to the Gmail account that ran setupWebsite.
- Website submissions send an alert after Google Forms saves the response. A form submission trigger covers customers who use the Google Form directly. Leave the extra **Get email notifications for new responses** option off to avoid duplicate alerts on direct entries.
- Free Gmail accounts have [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas). If email delivery fails after saving, the request remains in **Responses**. Check the responses and **Apps Script → Executions** if an alert is missing.
- Keep the original form questions so their IDs stay intact. No customer details are returned by the public ratings feed.

## Moderate reviews

- New rows start as **Pending**. Use the status dropdown in column A. **Approved** ratings count toward the average. The site displays up to 12 recent approved comments alongside the existing testimonials. Ratings with no comment count too.
- Approve genuine feedback regardless of the score. Reject spam, duplicates, tests and comments with personal information. Approval is moderation, not proof of purchase. Anonymous submissions cannot establish one vote per customer.
- Keep old private reviews private. Never copy contact information or quotes into the ratings sheet. The site shows the average only once there is an approved website rating. Existing testimonials, Disqus comments and Google reviews are excluded.
- Reload the site after moderation. Allow up to two minutes for the cached feed to update. To hide a review, change its status back to **Pending** or **Rejected**. If a genuine comment is unsuitable for publication, clear the comment with the customer’s permission and approve the star rating alone.
