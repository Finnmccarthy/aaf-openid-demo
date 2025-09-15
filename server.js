const express = require('express');
const session = require('express-session');
const passport = require('passport');
const OpenIDConnectStrategy = require('passport-openidconnect').Strategy;
const crypto = require('crypto');
const https = require('https');
const fs = require('fs');
const req = require("express/lib/request");
require('dotenv').config();

const app = express();

// Serve static files from /public
app.use(express.static('public'));

// Define the location of SSL certificates
const certificate = fs.readFileSync(process.env.CERTIFICATE, 'utf8');
const privateKey = fs.readFileSync(process.env.PRIVATE_KEY, 'utf8');

const credentials = { key: privateKey, cert: certificate };

// Session configuration
app.use(session({
    secret: crypto.randomBytes(64).toString('hex'),
    resave: true,
    saveUninitialized: false,
    cookie: {
        secure: true, // Set to true if using HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Passport configuration
app.use(passport.initialize());
app.use(passport.session());

// Debug middleware to log session state
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path} - Session ID: ${req.sessionID}`);
    console.log('Session data:', req.session);
    console.log('Is authenticated:', req.isAuthenticated());
    next();
});

// Passport serialization
passport.serializeUser((user, done) => {
    console.log('Serializing user:', user);
    done(null, user); // Store the entire user object
});

passport.deserializeUser((user, done) => {
    console.log('Deserializing user:', user);
    done(null, user); // Return the user object
});

// AAF OpenID Connect Strategy
passport.use('aaf', new OpenIDConnectStrategy({
    issuer: 'https://central.test.aaf.edu.au',
    authorizationURL: 'https://central.test.aaf.edu.au/oidc/authorize',
    tokenURL: 'https://central.test.aaf.edu.au/oidc/token',
    userInfoURL: 'https://central.test.aaf.edu.au/oidc/userinfo',
    clientID: process.env.AAF_CLIENT_ID,
    clientSecret: process.env.AAF_CLIENT_SECRET,
    callbackURL: process.env.AAF_CALLBACK_URL,
    scope: 'openid profile email'
}, (issuer, profile, done) => {
    // Debug logging
    console.log('AAF Authentication Success!');
    console.log('Issuer:', issuer);
    console.log('Profile:', JSON.stringify(profile, null, 2));

    return done(null, {
        id: profile.id,
        displayName: profile.displayName,
        email: profile.emails?.[0]?.value,
        provider: 'aaf',
        profile: profile
    });
}));

// Middleware to check if a user is authenticated
const ensureAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    res.redirect('/login');
};

app.get('/login', (req, res) => {
    res.sendFile(__dirname + '/public/login.html');
});

app.get('/profile', ensureAuthenticated, (req, res) => {
    res.sendFile(__dirname + '/public/profile.html');
});

// API endpoint to get user data for the profile page
app.get('/api/user', ensureAuthenticated, (req, res) => {
    res.json(req.user);
});

// Auth routes
app.get('/auth/aaf', passport.authenticate('aaf'));

app.get('/auth/aaf/callback',
    passport.authenticate('aaf', {
        failureRedirect: '/login',
        failureFlash: false
    }),
    (req, res) => {
        // Successful authentication
        console.log('Callback successful, user:', req.user);
        console.log('Session after auth:', req.session);
        console.log('Is authenticated after callback:', req.isAuthenticated());

        // Force session save before redirect
        req.session.save((err) => {
            if (err) {
                console.error('Session save error:', err);
                return res.redirect('/login');
            }
            console.log('Session saved successfully, redirecting to profile');
            res.redirect('/profile');
        });
    }
);

app.get('/logout', (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        res.redirect('/');
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error occurred:', err.stack);
    res.status(500).send('Something broke! Check the console for details.');
});

// Start HTTPS server
const httpsServer = https.createServer(credentials, app);

httpsServer.listen(443, () => {
    console.log('HTTPS Server running on https://' + process.env.DOMAIN);
});

/* Or if you would rather HTTP, comment the above HTTPS section and uncomment this section
const PORT = process.env.PORT || 3000; // Can be any port

app.listen(PORT, () => {
    console.log(`Server running on http://` + process.env.DOMAIN + `:${PORT}`);
});
*/