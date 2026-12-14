<?php
/**
 * Prevent duplicate newsletter subscriptions in Contact Form 7.
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Validates newsletter addresses against submissions stored by CFDB7.
 */
class Fresh_Bites_Newsletter_Subscription {

	const FORM_ID = 50;
	const EMAIL_FIELD = 'your-email';
	const DUPLICATE_MESSAGE = "You're already subscribed!";

	/**
	 * Registers Contact Form 7 validation filters.
	 *
	 * @return void
	 */
	public function register() {
		add_filter( 'wpcf7_validate_email', array( $this, 'validate_email' ), 20, 2 );
		add_filter( 'wpcf7_validate_email*', array( $this, 'validate_email' ), 20, 2 );
	}

	/**
	 * Rejects addresses already present in CFDB7 submissions for form 50.
	 *
	 * @param WPCF7_Validation $result Validation result.
	 * @param WPCF7_FormTag    $tag    Form field being validated.
	 * @return WPCF7_Validation
	 */
	public function validate_email( $result, $tag ) {
		$contact_form = wpcf7_get_current_contact_form();

		if (
			! $contact_form ||
			self::FORM_ID !== (int) $contact_form->id() ||
			self::EMAIL_FIELD !== $tag->name
		) {
			return $result;
		}

		$submission = WPCF7_Submission::get_instance();
		$email      = $submission ? $submission->get_posted_data( self::EMAIL_FIELD ) : null;

		if ( ! is_string( $email ) || '' === trim( $email ) ) {
			return $result;
		}

		$email_exists = $this->email_exists( $email );

		if ( null === $email_exists ) {
			$result->invalidate( $tag, 'We could not verify your subscription right now. Please try again.' );
		} elseif ( $email_exists ) {
			$result->invalidate( $tag, self::DUPLICATE_MESSAGE );
		}

		return $result;
	}

	/**
	 * Checks the existing CFDB7 serialized submissions for a normalized email.
	 *
	 * @param string $email Submitted email address.
	 * @return bool|null True if found, false if not found, or null on database error.
	 */
	private function email_exists( $email ) {
		global $wpdb;

		$database   = apply_filters( 'cfdb7_database', $wpdb );
		$table_name = $database->prefix . 'db7_forms';
		$rows       = $database->get_col(
			$database->prepare(
				"SELECT form_value FROM {$table_name} WHERE form_post_id = %d AND form_value LIKE %s",
				self::FORM_ID,
				'%' . self::EMAIL_FIELD . '%'
			)
		);

		if ( ! empty( $database->last_error ) ) {
			error_log( 'Fresh Bites newsletter duplicate check failed: ' . $database->last_error );
			return null;
		}

		$normalized_email = strtolower( trim( $email ) );

		foreach ( $rows as $form_value ) {
			$data = maybe_unserialize( $form_value );

			if (
				is_array( $data ) &&
				isset( $data[ self::EMAIL_FIELD ] ) &&
				is_string( $data[ self::EMAIL_FIELD ] ) &&
				$normalized_email === strtolower( trim( $data[ self::EMAIL_FIELD ] ) )
			) {
				return true;
			}
		}

		return false;
	}
}
