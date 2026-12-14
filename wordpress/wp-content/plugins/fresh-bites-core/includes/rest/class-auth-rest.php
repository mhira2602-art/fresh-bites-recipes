<?php
/**
 * Authentication endpoints for the Fresh Bites REST API.
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Registers registration, login, logout, and current-user endpoints.
 */
class Fresh_Bites_Auth_Rest {

	const REST_NAMESPACE    = 'fresh-bites/v1';
	const SESSION_META_KEY  = '_fresh_bites_sessions';
	const SAVED_RECIPES_META_KEY = '_fresh_bites_saved_recipes';
	const SESSION_TTL       = 2592000;
	const LOGIN_LIMIT       = 5;
	const LOGIN_WINDOW      = 900;
	const REGISTER_LIMIT    = 5;
	const REGISTER_WINDOW   = 3600;

	/**
	 * Registers the authentication routes.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * Registers public and token-protected routes.
	 *
	 * @return void
	 */
	public function register_routes() {
		register_rest_route(
			self::REST_NAMESPACE,
			'/register',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'register_user' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/login',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'login' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/logout',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'logout' ),
				'permission_callback' => array( $this, 'authenticate_request' ),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/me',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( $this, 'get_current_profile' ),
				'permission_callback' => array( $this, 'authenticate_request' ),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/me',
			array(
				'methods'             => 'PUT',
				'callback'            => array( $this, 'update_current_profile' ),
				'permission_callback' => array( $this, 'authenticate_request' ),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/me',
			array(
				'methods'             => 'DELETE',
				'callback'            => array( $this, 'delete_current_account' ),
				'permission_callback' => array( $this, 'authenticate_request' ),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/saved-recipes',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( $this, 'get_saved_recipes' ),
				'permission_callback' => array( $this, 'authenticate_request' ),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/saved-recipes',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'save_recipe' ),
				'permission_callback' => array( $this, 'authenticate_request' ),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/saved-recipes',
			array(
				'methods'             => 'DELETE',
				'callback'            => array( $this, 'remove_saved_recipe' ),
				'permission_callback' => array( $this, 'authenticate_request' ),
			)
		);
	}

	/**
	 * Creates a Subscriber account and issues a bearer session token.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return WP_REST_Response|WP_Error
	 */
	public function register_user( $request ) {
		$rate_limit = $this->check_rate_limit( 'register', self::REGISTER_LIMIT, self::REGISTER_WINDOW );
		if ( is_wp_error( $rate_limit ) ) {
			return $rate_limit;
		}

		$username = $request->get_param( 'username' );
		$email    = $request->get_param( 'email' );
		$password = $request->get_param( 'password' );

		if ( ! is_string( $username ) || '' === trim( $username ) || strlen( $username ) > 60 ) {
			return new WP_Error( 'rest_invalid_username', __( 'Enter a valid username.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		$username = sanitize_user( $username, true );
		if ( '' === $username || ! validate_username( $username ) ) {
			return new WP_Error( 'rest_invalid_username', __( 'Enter a valid username.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		if ( ! is_string( $email ) || '' === trim( $email ) || strlen( $email ) > 254 ) {
			return new WP_Error( 'rest_invalid_email', __( 'Enter a valid email address.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		$email = sanitize_email( $email );
		if ( ! is_email( $email ) ) {
			return new WP_Error( 'rest_invalid_email', __( 'Enter a valid email address.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		$password_characters = is_string( $password ) ? preg_match_all( '/./us', $password, $matches ) : false;
		if ( false === $password_characters || $password_characters < 12 || strlen( $password ) > 4096 ) {
			return new WP_Error( 'rest_invalid_password', __( 'Password must be between 12 and 4096 characters.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		if ( username_exists( $username ) ) {
			return new WP_Error( 'rest_username_exists', __( 'That username is unavailable.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		if ( email_exists( $email ) ) {
			return new WP_Error( 'rest_email_exists', __( 'That email address is unavailable.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		if ( ! get_role( 'subscriber' ) ) {
			return new WP_Error( 'rest_registration_unavailable', __( 'Registration is temporarily unavailable.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		$user_id = wp_insert_user(
			array(
				'user_login' => $username,
				'user_email' => $email,
				'user_pass'  => $password,
				'role'       => 'subscriber',
			)
		);

		if ( is_wp_error( $user_id ) ) {
			return new WP_Error( 'rest_registration_failed', __( 'Unable to create the account.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		return $this->create_session_response( $user_id, 201 );
	}

	/**
	 * Authenticates credentials through WordPress and issues a bearer token.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return WP_REST_Response|WP_Error
	 */
	public function login( $request ) {
		$rate_limit = $this->check_rate_limit( 'login', self::LOGIN_LIMIT, self::LOGIN_WINDOW );
		if ( is_wp_error( $rate_limit ) ) {
			return $rate_limit;
		}

		$username = $request->get_param( 'username' );
		$password = $request->get_param( 'password' );
		if ( ! is_string( $username ) || '' === trim( $username ) || strlen( $username ) > 254 ||
			! is_string( $password ) || '' === $password || strlen( $password ) > 4096 ) {
			return new WP_Error( 'rest_invalid_credentials', __( 'Invalid username or password.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		$user = wp_authenticate( trim( $username ), $password );
		if ( is_wp_error( $user ) ) {
			return new WP_Error( 'rest_invalid_credentials', __( 'Invalid username or password.', 'fresh-bites-core' ), array( 'status' => 401 ) );
		}

		$this->clear_rate_limit( 'login' );

		return $this->create_session_response( $user->ID, 200 );
	}

	/**
	 * Revokes the bearer token used for the request.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return WP_REST_Response|WP_Error
	 */
	public function logout( $request ) {
		$token_data = $this->get_token_data( $request );
		if ( is_wp_error( $token_data ) ) {
			return $token_data;
		}

		$sessions = $this->get_sessions( $token_data['user_id'] );
		unset( $sessions[ $token_data['hash'] ] );

		if ( ! $this->save_sessions( $token_data['user_id'], $sessions ) ) {
			return new WP_Error( 'rest_session_revoke_failed', __( 'Unable to revoke this session.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		return new WP_REST_Response( array( 'logged_out' => true ), 200 );
	}

	/**
	 * Returns the authenticated user's public profile.
	 *
	 * @return WP_REST_Response|WP_Error
	 */
	public function get_current_profile() {
		$user = wp_get_current_user();
		if ( ! $user->exists() ) {
			return new WP_Error( 'rest_unauthorized', __( 'Authentication required.', 'fresh-bites-core' ), array( 'status' => 401 ) );
		}

		$response = new WP_REST_Response( $this->format_profile( $user ), 200 );
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Updates the authenticated user's display name and email address.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return WP_REST_Response|WP_Error
	 */
	public function update_current_profile( $request ) {
		$user = wp_get_current_user();
		if ( ! $user->exists() ) {
			return new WP_Error( 'rest_unauthorized', __( 'Authentication required.', 'fresh-bites-core' ), array( 'status' => 401 ) );
		}

		$params         = $request->get_params();
		$allowed_fields = array( 'display_name', 'email' );
		if ( empty( $params ) ) {
			return new WP_Error( 'rest_invalid_profile', __( 'Provide a display name or email address to update.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		foreach ( array_keys( $params ) as $param ) {
			if ( ! in_array( $param, $allowed_fields, true ) ) {
				return new WP_Error( 'rest_invalid_profile_field', __( 'Only the display name and email address can be updated.', 'fresh-bites-core' ), array( 'status' => 400 ) );
			}
		}

		$user_data = array(
			'ID' => $user->ID,
		);

		if ( array_key_exists( 'display_name', $params ) ) {
			$display_name = $params['display_name'];
			if ( ! is_string( $display_name ) || '' === trim( $display_name ) || strlen( $display_name ) > 250 ) {
				return new WP_Error( 'rest_invalid_display_name', __( 'Enter a valid display name.', 'fresh-bites-core' ), array( 'status' => 400 ) );
			}

			$display_name = sanitize_text_field( $display_name );
			if ( '' === $display_name || strlen( $display_name ) > 250 ) {
				return new WP_Error( 'rest_invalid_display_name', __( 'Enter a valid display name.', 'fresh-bites-core' ), array( 'status' => 400 ) );
			}

			$user_data['display_name'] = $display_name;
		}

		if ( array_key_exists( 'email', $params ) ) {
			$email = $params['email'];
			if ( ! is_string( $email ) || '' === trim( $email ) || strlen( $email ) > 254 ) {
				return new WP_Error( 'rest_invalid_email', __( 'Enter a valid email address.', 'fresh-bites-core' ), array( 'status' => 400 ) );
			}

			$email = sanitize_email( $email );
			if ( ! is_email( $email ) ) {
				return new WP_Error( 'rest_invalid_email', __( 'Enter a valid email address.', 'fresh-bites-core' ), array( 'status' => 400 ) );
			}

			$email_user_id = email_exists( $email );
			if ( $email_user_id && (int) $email_user_id !== (int) $user->ID ) {
				return new WP_Error( 'rest_email_exists', __( 'That email address is unavailable.', 'fresh-bites-core' ), array( 'status' => 400 ) );
			}

			$user_data['user_email'] = $email;
		}

		$updated_user_id = wp_update_user( $user_data );
		if ( is_wp_error( $updated_user_id ) ) {
			return new WP_Error( 'rest_profile_update_failed', __( 'Unable to update the profile.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		$updated_user = get_userdata( $user->ID );
		if ( ! $updated_user ) {
			return new WP_Error( 'rest_profile_update_failed', __( 'Unable to retrieve the updated profile.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		$response = new WP_REST_Response( $this->format_profile( $updated_user ), 200 );
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Permanently deletes the authenticated user's account.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return WP_REST_Response|WP_Error
	 */
	public function delete_current_account( $request ) {
		$user = wp_get_current_user();
		if ( ! $user->exists() ) {
			return new WP_Error( 'rest_unauthorized', __( 'Authentication required.', 'fresh-bites-core' ), array( 'status' => 401 ) );
		}

		$current_password = $request->get_param( 'current_password' );
		if ( ! is_string( $current_password ) || '' === $current_password || strlen( $current_password ) > 4096 ) {
			return new WP_Error( 'rest_invalid_password', __( 'Enter your current password to delete the account.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		if ( ! wp_check_password( $current_password, $user->user_pass, $user->ID ) ) {
			return new WP_Error( 'rest_invalid_password', __( 'The current password is incorrect.', 'fresh-bites-core' ), array( 'status' => 403 ) );
		}

		$elevated_capabilities = array(
			'manage_options',
			'manage_network',
			'manage_network_options',
			'manage_network_users',
			'manage_sites',
			'create_users',
			'edit_users',
			'delete_users',
			'promote_users',
			'install_plugins',
			'activate_plugins',
			'update_plugins',
			'install_themes',
			'edit_themes',
			'edit_files',
		);
		if ( is_super_admin( $user->ID ) || in_array( 'administrator', $user->roles, true ) ) {
			return new WP_Error( 'rest_account_deletion_forbidden', __( 'Accounts with administrative privileges cannot be deleted here.', 'fresh-bites-core' ), array( 'status' => 403 ) );
		}

		foreach ( $elevated_capabilities as $capability ) {
			if ( user_can( $user, $capability ) ) {
				return new WP_Error( 'rest_account_deletion_forbidden', __( 'Accounts with elevated privileges cannot be deleted here.', 'fresh-bites-core' ), array( 'status' => 403 ) );
			}
		}

		WP_Session_Tokens::get_instance( $user->ID )->destroy_all();
		if ( ! $this->save_sessions( $user->ID, array() ) ) {
			return new WP_Error( 'rest_session_revoke_failed', __( 'Unable to revoke account sessions.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		if ( is_multisite() ) {
			require_once ABSPATH . 'wp-admin/includes/ms.php';
			$deleted = wpmu_delete_user( $user->ID );
		} else {
			require_once ABSPATH . 'wp-admin/includes/user.php';
			$deleted = wp_delete_user( $user->ID );
		}

		if ( ! $deleted ) {
			return new WP_Error( 'rest_account_deletion_failed', __( 'Unable to delete the account.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		$response = new WP_REST_Response( array( 'deleted' => true ), 200 );
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Returns the authenticated user's saved recipes.
	 *
	 * @return WP_REST_Response|WP_Error
	 */
	public function get_saved_recipes() {
		$user = wp_get_current_user();
		$ids  = $this->get_saved_recipe_ids( $user->ID );
		$recipes = array();

		foreach ( array_reverse( $ids ) as $recipe_id ) {
			$recipe = get_post( $recipe_id );
			if ( ! $recipe || 'recipe' !== $recipe->post_type || 'publish' !== $recipe->post_status ) {
				continue;
			}

			$recipes[] = array(
				'id'    => (int) $recipe->ID,
				'slug'  => (string) $recipe->post_name,
				'title' => (string) get_the_title( $recipe ),
			);
		}

		$response = new WP_REST_Response( array( 'recipes' => $recipes ), 200 );
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Saves a published recipe for the authenticated user.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return WP_REST_Response|WP_Error
	 */
	public function save_recipe( $request ) {
		$user      = wp_get_current_user();
		$recipe_id = $request->get_param( 'recipe_id' );
		if ( ! is_int( $recipe_id ) || $recipe_id <= 0 ) {
			return new WP_Error( 'rest_invalid_recipe', __( 'Provide a valid recipe to save.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		$recipe    = get_post( $recipe_id );

		if ( ! $recipe || 'recipe' !== $recipe->post_type || 'publish' !== $recipe->post_status ) {
			return new WP_Error( 'rest_invalid_recipe', __( 'That recipe is unavailable.', 'fresh-bites-core' ), array( 'status' => 404 ) );
		}

		$ids = $this->get_saved_recipe_ids( $user->ID );
		if ( ! in_array( $recipe_id, $ids, true ) ) {
			$ids[] = $recipe_id;
			update_user_meta( $user->ID, self::SAVED_RECIPES_META_KEY, $ids );
			if ( $this->get_saved_recipe_ids( $user->ID ) !== $ids ) {
				return new WP_Error( 'rest_saved_recipe_failed', __( 'Unable to save this recipe.', 'fresh-bites-core' ), array( 'status' => 500 ) );
			}
		}

		$response = new WP_REST_Response( array( 'saved' => true ), 200 );
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Removes a recipe from the authenticated user's saved recipes.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return WP_REST_Response|WP_Error
	 */
	public function remove_saved_recipe( $request ) {
		$user      = wp_get_current_user();
		$recipe_id = $request->get_param( 'recipe_id' );
		if ( ! is_int( $recipe_id ) || $recipe_id <= 0 ) {
			return new WP_Error( 'rest_invalid_recipe', __( 'Provide a valid recipe to remove.', 'fresh-bites-core' ), array( 'status' => 400 ) );
		}

		$existing_ids = $this->get_saved_recipe_ids( $user->ID );
		$ids = array_values(
			array_filter(
				$existing_ids,
				static function ( $saved_id ) use ( $recipe_id ) {
					return $saved_id !== $recipe_id;
				}
			)
		);
		if ( $ids !== $existing_ids ) {
			update_user_meta( $user->ID, self::SAVED_RECIPES_META_KEY, $ids );
			if ( $this->get_saved_recipe_ids( $user->ID ) !== $ids ) {
				return new WP_Error( 'rest_saved_recipe_failed', __( 'Unable to remove this recipe.', 'fresh-bites-core' ), array( 'status' => 500 ) );
			}
		}

		$response = new WP_REST_Response( array( 'saved' => true ), 200 );
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Returns valid saved recipe IDs for a user.
	 *
	 * @param int $user_id User ID.
	 * @return int[]
	 */
	private function get_saved_recipe_ids( $user_id ) {
		$stored_ids = get_user_meta( $user_id, self::SAVED_RECIPES_META_KEY, true );
		if ( ! is_array( $stored_ids ) ) {
			return array();
		}

		$ids = array_map( 'absint', $stored_ids );
		return array_values( array_unique( array_filter( $ids ) ) );
	}

	/**
	 * Validates the bearer token and establishes the current WordPress user.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return true|WP_Error
	 */
	public function authenticate_request( $request ) {
		$token_data = $this->get_token_data( $request );
		if ( is_wp_error( $token_data ) ) {
			return $token_data;
		}

		$sessions = $this->get_sessions( $token_data['user_id'] );
		if ( ! isset( $sessions[ $token_data['hash'] ] ) || (int) $sessions[ $token_data['hash'] ] <= time() ) {
			return new WP_Error( 'rest_unauthorized', __( 'Authentication required.', 'fresh-bites-core' ), array( 'status' => 401 ) );
		}

		$user = get_userdata( $token_data['user_id'] );
		if ( ! $user ) {
			return new WP_Error( 'rest_unauthorized', __( 'Authentication required.', 'fresh-bites-core' ), array( 'status' => 401 ) );
		}

		wp_set_current_user( $user->ID );
		return true;
	}

	/**
	 * Parses the bearer token and derives its stored hash.
	 *
	 * Tokens include the public user ID so its per-user session metadata can
	 * be found without a global scan; the random portion provides the secret.
	 *
	 * @param WP_REST_Request $request Request object.
	 * @return array|WP_Error
	 */
	private function get_token_data( $request ) {
		$authorization = $request->get_header( 'authorization' );
		if ( ! is_string( $authorization ) || ! preg_match( '/^Bearer ([1-9][0-9]*)\.([a-f0-9]{64})$/i', $authorization, $matches ) ) {
			return new WP_Error( 'rest_unauthorized', __( 'Authentication required.', 'fresh-bites-core' ), array( 'status' => 401 ) );
		}

		$user_id = absint( $matches[1] );
		if ( ! $user_id ) {
			return new WP_Error( 'rest_unauthorized', __( 'Authentication required.', 'fresh-bites-core' ), array( 'status' => 401 ) );
		}

		$token = $matches[1] . '.' . strtolower( $matches[2] );
		return array(
			'user_id' => $user_id,
			'hash'    => hash( 'sha256', $token ),
		);
	}

	/**
	 * Creates and stores a new hashed session token.
	 *
	 * @param int $user_id User ID.
	 * @param int $status  Response status.
	 * @return WP_REST_Response|WP_Error
	 */
	private function create_session_response( $user_id, $status ) {
		try {
			$token = absint( $user_id ) . '.' . bin2hex( random_bytes( 32 ) );
		} catch ( Exception $exception ) {
			return new WP_Error( 'rest_session_create_failed', __( 'Unable to create a session.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		$expires_at = time() + self::SESSION_TTL;
		$sessions   = $this->get_sessions( $user_id );

		foreach ( $sessions as $hash => $expiry ) {
			if ( (int) $expiry <= time() ) {
				unset( $sessions[ $hash ] );
			}
		}

		$sessions[ hash( 'sha256', $token ) ] = $expires_at;
		if ( ! $this->save_sessions( $user_id, $sessions ) ) {
			return new WP_Error( 'rest_session_create_failed', __( 'Unable to create a session.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		$user = get_userdata( $user_id );
		if ( ! $user ) {
			return new WP_Error( 'rest_session_create_failed', __( 'Unable to create a session.', 'fresh-bites-core' ), array( 'status' => 500 ) );
		}

		$response = new WP_REST_Response(
			array(
				'token'      => $token,
				'expires_at' => $expires_at,
				'user'       => $this->format_profile( $user ),
			),
			$status
		);
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Retrieves the user's hashed session map.
	 *
	 * @param int $user_id User ID.
	 * @return array
	 */
	private function get_sessions( $user_id ) {
		$sessions = get_user_meta( $user_id, self::SESSION_META_KEY, true );
		return is_array( $sessions ) ? $sessions : array();
	}

	/**
	 * Stores the user's hashed session map, deleting empty metadata.
	 *
	 * @param int   $user_id  User ID.
	 * @param array $sessions Session hashes mapped to expiry timestamps.
	 * @return bool
	 */
	private function save_sessions( $user_id, $sessions ) {
		if ( empty( $sessions ) ) {
			delete_user_meta( $user_id, self::SESSION_META_KEY );
			return empty( get_user_meta( $user_id, self::SESSION_META_KEY, true ) );
		}

		return false !== update_user_meta( $user_id, self::SESSION_META_KEY, $sessions );
	}

	/**
	 * Applies an IP-based transient rate limit to public auth endpoints.
	 *
	 * @param string $action Action key.
	 * @param int    $limit  Maximum requests.
	 * @param int    $window Limit duration in seconds.
	 * @return true|WP_Error
	 */
	private function check_rate_limit( $action, $limit, $window ) {
		$ip         = isset( $_SERVER['REMOTE_ADDR'] ) && is_string( $_SERVER['REMOTE_ADDR'] ) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
		$transient  = $this->get_rate_limit_key( $action, $ip );
		$attempts   = (int) get_transient( $transient );

		if ( $attempts >= $limit ) {
			return new WP_Error( 'rest_rate_limited', __( 'Too many requests. Please try again later.', 'fresh-bites-core' ), array( 'status' => 429 ) );
		}

		set_transient( $transient, $attempts + 1, $window );
		return true;
	}

	/**
	 * Clears the login rate limit after successful authentication.
	 *
	 * @param string $action Action key.
	 * @return void
	 */
	private function clear_rate_limit( $action ) {
		$ip = isset( $_SERVER['REMOTE_ADDR'] ) && is_string( $_SERVER['REMOTE_ADDR'] ) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
		delete_transient( $this->get_rate_limit_key( $action, $ip ) );
	}

	/**
	 * Builds a non-reversible, bounded transient key for an IP and action.
	 *
	 * @param string $action Action key.
	 * @param string $ip     Client address.
	 * @return string
	 */
	private function get_rate_limit_key( $action, $ip ) {
		return 'fb_auth_' . $action . '_' . substr( hash( 'sha256', $ip ), 0, 32 );
	}

	/**
	 * Returns only non-sensitive profile fields.
	 *
	 * @param WP_User $user WordPress user.
	 * @return array
	 */
	private function format_profile( $user ) {
		return array(
			'id'           => (int) $user->ID,
			'username'     => $user->user_login,
			'email'        => $user->user_email,
			'display_name' => $user->display_name,
		);
	}
}
