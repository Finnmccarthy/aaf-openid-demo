
# AAF OIDC Demo

A simple demo OIDC app to demonstrate how to add AAF authentication to your Node.js web-app using Passport.
Developed for the RSAA25 conference.

Further details on setting up an AAF OpenID connect service https://tutorials.aaf.edu.au/openid-connect-series/

For further assistance, please contact support@aaf.edu.au


## Installation

Clone repo
```bash
  git clone REPO-URL
  cd file-name
```

Add service details to `.env`. See Environment Variables for more details.



Install npm dependencies and start the app

```bash
  npm install
  npm start
```

## Environment Variables

To run this project, you will need to modify the following environment variables in your .env file.

`AAF_CLIENT_ID`: Your service identifier in Federation Manager.

`AFF_CLIENT_SECRET`: Client Secret key obtained after creating an OpenID Connect service in Federation Manager.

`DOMAIN`: the url you will use to access the service

`AAF_CALLBACK_URL`: change example.com.au to match your domain. (This can even be localhost and needs to be added to be added as a redirect URL to your service in Federation Manager)
