// Single source of truth for the "get started" page.
// `{{domain}}` in snippets is replaced by the visitor's own domain on the page.

export const issuer = "https://own.id"

export const endpoints = {
	discovery: `${issuer}/.well-known/openid-configuration`,
	authorize: `${issuer}/api/openid/authorize`,
	token: `${issuer}/api/openid/token`,
	userinfo: `${issuer}/api/openid/userinfo`,
	jwks: `${issuer}/api/openid/jwks`,
}

export const defaultDomain = "example.com"

// icon = file name (without .svg) in src/assets/images/icons/tech
// libs[].lang / installLang = highlighting language of the code / install command (install defaults to bash)
// libs[].redirect is the library's default callback path (what the user must expect on their domain)
export const languages = [
	{
		id: "javascript",
		icon: "javascript",
		name: "JavaScript",
		libs: [
			{
				id: "oidc-client-ts",
				icon: "chrome",
				name: "oidc-client-ts",
				lang: "javascript",
				install: "npm install oidc-client-ts",
				redirect: "/callback",
				note: "For browser single-page apps, with any front-end framework (Vue, Svelte, Angular, ...). PKCE is enabled automatically.",
				code: `import { UserManager } from "oidc-client-ts"

const userManager = new UserManager({
  authority: "${issuer}",
  client_id: "{{domain}}",
  redirect_uri: "https://{{domain}}/callback",
  response_type: "code",
  scope: "openid email profile",
})

// on your "Sign in" button
await userManager.signinRedirect()

// on the /callback page
const user = await userManager.signinCallback()
console.log(user.profile) // { sub, email, ... }`,
			},
			{
				id: "react-oidc-context",
				icon: "react",
				name: "React",
				lang: "jsx",
				install: "npm install react-oidc-context oidc-client-ts",
				redirect: "/callback",
				note: "Uses react-oidc-context, a thin React wrapper around oidc-client-ts. It handles the callback automatically.",
				code: `import { AuthProvider, useAuth } from "react-oidc-context"

const config = {
  authority: "${issuer}",
  client_id: "{{domain}}",
  redirect_uri: "https://{{domain}}/callback",
  onSigninCallback: () => window.history.replaceState({}, "", "/"),
}

function App() {
  const auth = useAuth()
  if (auth.isLoading) return <p>Loading…</p>
  if (!auth.isAuthenticated) {
    return <button onClick={() => auth.signinRedirect()}>Sign in</button>
  }
  return <p>Hello {auth.user.profile.email}</p>
}

root.render(
  <AuthProvider {...config}>
    <App />
  </AuthProvider>,
)`,
			},
			{
				id: "openid-client",
				icon: "nodejs",
				name: "Node.js",
				lang: "javascript",
				install: "npm install openid-client express express-session",
				redirect: "/callback",
				note: "Server-side example with openid-client and Express. The PKCE verifier and state are kept in the session between the two requests.",
				code: `import express from "express"
import session from "express-session"
import * as client from "openid-client"

// public client: no secret, so client authentication is "none"
const config = await client.discovery(new URL("${issuer}"), "{{domain}}", undefined, client.None())

const app = express()
app.use(session({ secret: "change-me", resave: false, saveUninitialized: false }))

app.get("/login", async (req, res) => {
  const code_verifier = client.randomPKCECodeVerifier()
  const state = client.randomState()
  req.session.oidc = { code_verifier, state }

  res.redirect(
    client.buildAuthorizationUrl(config, {
      redirect_uri: "https://{{domain}}/callback",
      scope: "openid email profile",
      state,
      code_challenge: await client.calculatePKCECodeChallenge(code_verifier),
      code_challenge_method: "S256",
    }).href,
  )
})

app.get("/callback", async (req, res) => {
  const { code_verifier, state } = req.session.oidc
  const tokens = await client.authorizationCodeGrant(
    config,
    new URL(req.originalUrl, "https://{{domain}}"),
    { pkceCodeVerifier: code_verifier, expectedState: state },
  )
  res.json(tokens.claims()) // { sub, email, ... }
})`,
			},
			{
				id: "authjs",
				icon: "nextjs",
				name: "Next.js",
				lang: "typescript",
				install: "npm install next-auth@beta",
				redirect: "/api/auth/callback/ownid",
				note: "Uses Auth.js. Put this in auth.ts, then export the handlers from app/api/auth/[...nextauth]/route.ts as usual.",
				code: `import NextAuth from "next-auth"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    {
      id: "ownid",
      name: "Own.ID",
      type: "oidc",
      issuer: "${issuer}",
      clientId: "{{domain}}",
      client: { token_endpoint_auth_method: "none" }, // no client secret
      checks: ["pkce", "state"],
    },
  ],
})`,
			},
		],
	},
	{
		id: "python",
		icon: "python",
		name: "Python",
		libs: [
			{
				id: "flask",
				icon: "flask",
				name: "Flask",
				lang: "python",
				install: "pip install flask authlib requests",
				redirect: "/callback",
				note: "Uses Authlib.",
				code: `from flask import Flask, url_for
from authlib.integrations.flask_client import OAuth

app = Flask(__name__)
app.secret_key = "change-me"  # the session stores the state and PKCE verifier

oauth = OAuth(app)
oauth.register(
    name="ownid",
    client_id="{{domain}}",
    server_metadata_url="${endpoints.discovery}",
    client_kwargs={
        "scope": "openid email profile",
        "code_challenge_method": "S256",
        "token_endpoint_auth_method": "none",  # public client, no secret
    },
)

@app.route("/login")
def login():
    return oauth.ownid.authorize_redirect(url_for("callback", _external=True))

@app.route("/callback")
def callback():
    token = oauth.ownid.authorize_access_token()
    return token["userinfo"]  # {"sub": ..., "email": ...}`,
			},
			{
				id: "django",
				icon: "django",
				name: "Django",
				lang: "python",
				install: "pip install authlib requests",
				redirect: "/callback",
				note: "Uses Authlib. Requires django.contrib.sessions. Map the two views to /login and /callback in urls.py (the callback route named \"callback\").",
				code: `from authlib.integrations.django_client import OAuth
from django.shortcuts import redirect
from django.urls import reverse

oauth = OAuth()
oauth.register(
    name="ownid",
    client_id="{{domain}}",
    server_metadata_url="${endpoints.discovery}",
    client_kwargs={
        "scope": "openid email profile",
        "code_challenge_method": "S256",
        "token_endpoint_auth_method": "none",  # public client, no secret
    },
)

def login(request):
    return oauth.ownid.authorize_redirect(request, request.build_absolute_uri(reverse("callback")))

def callback(request):
    token = oauth.ownid.authorize_access_token(request)
    request.session["user"] = token["userinfo"]  # {"sub": ..., "email": ...}
    return redirect("/")`,
			},
		],
	},
	{
		id: "go",
		icon: "go",
		name: "Go",
		libs: [
			{
				id: "go-oidc",
				icon: "go",
				name: "go-oidc",
				lang: "go",
				install: "go get github.com/coreos/go-oidc/v3/oidc golang.org/x/oauth2",
				redirect: "/callback",
				note: "Needs golang.org/x/oauth2 v0.13 or newer for the PKCE helpers. Keep the verifier and state server-side (session or signed cookie) between the two requests.",
				code: `provider, err := oidc.NewProvider(ctx, "${issuer}")
if err != nil { /* handle */ }

cfg := oauth2.Config{
	ClientID:    "{{domain}}", // no ClientSecret: public client
	Endpoint:    provider.Endpoint(),
	RedirectURL: "https://{{domain}}/callback",
	Scopes:      []string{oidc.ScopeOpenID, "email", "profile"},
}

// /login
verifier := oauth2.GenerateVerifier()
state := rand.Text() // any unguessable string
http.Redirect(w, r, cfg.AuthCodeURL(state, oauth2.S256ChallengeOption(verifier)), http.StatusFound)

// /callback (after checking r.URL.Query().Get("state") == state)
token, err := cfg.Exchange(ctx, r.URL.Query().Get("code"), oauth2.VerifierOption(verifier))
if err != nil { /* handle */ }

idToken, err := provider.Verifier(&oidc.Config{ClientID: cfg.ClientID}).
	Verify(ctx, token.Extra("id_token").(string))`,
			},
		],
	},
	{
		id: "java",
		icon: "java",
		name: "Java",
		libs: [
			{
				id: "spring-boot",
				icon: "spring",
				name: "Spring Boot",
				lang: "yaml",
				installLang: "groovy",
				install: "implementation 'org.springframework.boot:spring-boot-starter-oauth2-client'",
				redirect: "/login/oauth2/code/ownid",
				note: "Spring Security uses PKCE automatically for clients without a secret. Add the dependency, put this in application.yml, and enable http.oauth2Login().",
				code: `spring:
  security:
    oauth2:
      client:
        registration:
          ownid:
            client-id: {{domain}}
            client-authentication-method: none   # public client, PKCE is applied automatically
            authorization-grant-type: authorization_code
            scope: openid,email,profile
        provider:
          ownid:
            issuer-uri: ${issuer}`,
			},
		],
	},
	{
		id: "php",
		icon: "php",
		name: "PHP",
		libs: [
			{
				id: "league-oauth2-client",
				icon: "php",
				name: "oauth2-client",
				lang: "php",
				install: "composer require league/oauth2-client",
				redirect: "/callback",
				note: "Uses league/oauth2-client, version 2.6 or newer for PKCE.",
				code: `<?php
session_start();

$provider = new \\League\\OAuth2\\Client\\Provider\\GenericProvider([
    'clientId'                => '{{domain}}',   // no clientSecret: public client
    'redirectUri'             => 'https://{{domain}}/callback',
    'urlAuthorize'            => '${endpoints.authorize}',
    'urlAccessToken'          => '${endpoints.token}',
    'urlResourceOwnerDetails' => '${endpoints.userinfo}',
    'scopes'                  => ['openid', 'email', 'profile'],
    'pkceMethod'              => \\League\\OAuth2\\Client\\Provider\\AbstractProvider::PKCE_METHOD_S256,
]);

// login.php
$url = $provider->getAuthorizationUrl();
$_SESSION['state'] = $provider->getState();
$_SESSION['pkce'] = $provider->getPkceCode();
header('Location: ' . $url);

// callback.php
if (($_GET['state'] ?? '') !== ($_SESSION['state'] ?? null)) { exit('Invalid state'); }
$provider->setPkceCode($_SESSION['pkce']);
$token = $provider->getAccessToken('authorization_code', ['code' => $_GET['code']]);
$user = $provider->getResourceOwner($token)->toArray(); // ['sub' => ..., 'email' => ...]`,
			},
		],
	},
	{
		id: "ruby",
		icon: "ruby",
		name: "Ruby",
		libs: [
			{
				id: "omniauth",
				icon: "rails",
				name: "Rails",
				lang: "ruby",
				install: "bundle add omniauth_openid_connect omniauth-rails_csrf_protection",
				redirect: "/auth/ownid/callback",
				note: "Uses OmniAuth. Put this in config/initializers/omniauth.rb. Link to /auth/ownid with a POST button to start the sign-in.",
				code: `Rails.application.config.middleware.use OmniAuth::Builder do
  provider :openid_connect,
    name: :ownid,
    issuer: "${issuer}",
    discovery: true,
    pkce: true,
    scope: [:openid, :email, :profile],
    client_options: {
      identifier: "{{domain}}",
      redirect_uri: "https://{{domain}}/auth/ownid/callback",
    }
end`,
			},
		],
	},
	{
		id: "dotnet",
		icon: "dotnetcore",
		name: ".NET",
		libs: [
			{
				id: "aspnet-core",
				icon: "dotnetcore",
				name: "ASP.NET Core",
				lang: "csharp",
				install: "dotnet add package Microsoft.AspNetCore.Authentication.OpenIdConnect",
				redirect: "/signin-oidc",
				note: "Put this in Program.cs. Protect pages with [Authorize] or RequireAuthorization().",
				code: `builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = OpenIdConnectDefaults.AuthenticationScheme;
    })
    .AddCookie()
    .AddOpenIdConnect(options =>
    {
        options.Authority = "${issuer}";
        options.ClientId = "{{domain}}";   // no ClientSecret: public client
        options.ResponseType = "code";
        options.UsePkce = true;
        options.Scope.Add("email");
        options.Scope.Add("profile");
        options.SaveTokens = true;
    });`,
			},
		],
	},
]
