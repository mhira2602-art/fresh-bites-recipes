# Fresh Bites Core

## Authentication REST API

The plugin exposes these endpoints under `/wp-json/fresh-bites/v1`:

- `POST /register` — accepts `username`, `email`, and `password`; new accounts are assigned the Subscriber role.
- `POST /login` — accepts `username` (username or email) and `password`, authenticated with WordPress.
- `GET /me` — returns the current user's profile.
- `PUT /me` — updates the authenticated user's `display_name` and/or `email`.
- `DELETE /me` — permanently deletes the authenticated user's account after verifying `current_password`; administrative and elevated-privilege accounts cannot use this endpoint.
- `GET /saved-recipes` — lists the authenticated user's saved, published recipes.
- `POST /saved-recipes` — accepts a `recipe_id` and saves that published recipe for the authenticated user.
- `DELETE /saved-recipes` — accepts a `recipe_id` and removes that recipe from the authenticated user's saved recipes.
- `POST /logout` — revokes the bearer session used for the request.

Registration and login return a bearer `token`, its Unix `expires_at` timestamp, and the user profile. Include the token on protected requests as `Authorization: Bearer <token>`. Tokens expire after 30 days; only their SHA-256 hashes and expiry timestamps are stored in user metadata. The `PUT /me` request accepts only `display_name` and `email`; username and role cannot be changed through this endpoint. Login is limited to five attempts per IP per 15 minutes, and registration to five attempts per IP per hour.

Send `DELETE /me` with `current_password` in the request body. Successful deletion permanently removes the WordPress account and revokes its active sessions. On multisite installations, this deletes the account across the network.