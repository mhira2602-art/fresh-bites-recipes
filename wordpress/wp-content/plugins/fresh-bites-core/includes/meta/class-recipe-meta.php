<?php
/**
 * Registers Recipe meta fields (time, nutrition, ingredients).
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Fresh_Bites_Recipe_Meta
 *
 * Handles registration of structured meta fields for the 'recipe' post type.
 */
class Fresh_Bites_Recipe_Meta {

	/**
	 * Post type this meta is registered against.
	 *
	 * @var string
	 */
	const POST_TYPE = 'recipe';

	/**
	 * Hook registration into WordPress.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'init', array( $this, 'register_meta_fields' ),20);
		add_post_type_support( self::POST_TYPE, 'custom-fields' );
	}


	/**
	 * Registers all Recipe meta fields.
	 *
	 * @return void
	 */
	public function register_meta_fields() {
		$this->register_time_fields();
		$this->register_nutrition_fields();
		$this->register_ingredients_field();
	}

	/**
	 * Registers prep_time, cook_time, and total_time as non-negative integers (minutes).
	 *
	 * @return void
	 */
	private function register_time_fields() {
		$time_fields = array( 'prep_time', 'cook_time', 'total_time' );

		foreach ( $time_fields as $field ) {
			register_post_meta(
				self::POST_TYPE,
				$field,
				array(
					'type'              => 'integer',
					'description'       => sprintf(
						/* translators: %s: field name. */
						__( 'Recipe %s in minutes.', 'fresh-bites-core' ),
						$field
					),
					'single'            => true,
					'show_in_rest'      => array(
						'schema' => array(
							'type'    => 'integer',
							'minimum' => 0,
						),
					),
					'sanitize_callback' => array( $this, 'sanitize_non_negative_integer' ),
					'auth_callback'     => array( $this, 'auth_callback' ),
				)
			);
		}
	}

	/**
	 * Registers nutrition fields as non-negative numeric values.
	 *
	 * @return void
	 */
	private function register_nutrition_fields() {
		$nutrition_fields = array( 'calories', 'protein', 'carbohydrates', 'fat', 'fiber' );

		foreach ( $nutrition_fields as $field ) {
			register_post_meta(
				self::POST_TYPE,
				$field,
				array(
					'type'              => 'number',
					'description'       => sprintf(
						/* translators: %s: field name. */
						__( 'Recipe %s (numeric, unit implied by field).', 'fresh-bites-core' ),
						$field
					),
					'single'            => true,
					'show_in_rest'      => array(
						'schema' => array(
							'type'    => 'number',
							'minimum' => 0,
						),
					),
					'sanitize_callback' => array( $this, 'sanitize_non_negative_number' ),
					'auth_callback'     => array( $this, 'auth_callback' ),
				)
			);
		}
	}

	/**
	 * Registers the ingredients field as a structured array of objects.
	 *
	 * @return void
	 */
	private function register_ingredients_field() {
		register_post_meta(
			self::POST_TYPE,
			'ingredients',
			array(
				'type'              => 'array',
				'description'       => __( 'Structured list of recipe ingredients.', 'fresh-bites-core' ),
				'single'            => true,
				'default'           => array(),
				'show_in_rest'      => array(
					'schema' => array(
						'type'  => 'array',
						'items' => array(
							'type'       => 'object',
							'properties' => array(
								'quantity' => array(
									'type'    => 'number',
									'minimum' => 0,
								),
								'unit'     => array(
									'type' => 'string',
								),
								'name'     => array(
									'type' => 'string',
								),
							),
							'required'   => array( 'quantity', 'unit', 'name' ),
						),
					),
				),
				'sanitize_callback' => array( $this, 'sanitize_ingredients' ),
				'auth_callback'     => array( $this, 'auth_callback' ),
			)
		);
	}

	/**
	 * Sanitizes a value as a non-negative integer.
	 *
	 * @param mixed $value Raw meta value.
	 * @return int
	 */
	public function sanitize_non_negative_integer( $value ) {
		$value = absint( $value );
		return max( 0, $value );
	}

	/**
	 * Sanitizes a value as a non-negative float.
	 *
	 * @param mixed $value Raw meta value.
	 * @return float
	 */
	public function sanitize_non_negative_number( $value ) {
		$value = (float) $value;
		return max( 0, $value );
	}

	/**
	 * Sanitizes the ingredients array, enforcing the quantity/unit/name structure.
	 *
	 * @param mixed $value Raw meta value.
	 * @return array
	 */
	public function sanitize_ingredients( $value ) {
		if ( ! is_array( $value ) ) {
			return array();
		}

		$sanitized = array();

		foreach ( $value as $ingredient ) {
			if ( ! is_array( $ingredient ) ) {
				continue;
			}

			$quantity = isset( $ingredient['quantity'] ) ? (float) $ingredient['quantity'] : 0;
			$unit     = isset( $ingredient['unit'] ) ? sanitize_text_field( $ingredient['unit'] ) : '';
			$name     = isset( $ingredient['name'] ) ? sanitize_text_field( $ingredient['name'] ) : '';

			if ( '' === $name ) {
				continue;
			}

			$sanitized[] = array(
				'quantity' => max( 0, $quantity ),
				'unit'     => $unit,
				'name'     => $name,
			);
		}

		return $sanitized;
	}

	/**
	 * Auth callback for editing Recipe meta fields.
	 *
	 * @return bool
	 */
	/* public function auth_callback() {
		return current_user_can( 'edit_posts' );
	} */
public function auth_callback( $allowed, $meta_key, $object_id, $user_id, $cap ) {
		// Allow reading universally
		if ( 'edit_post_meta' !== $cap ) {
			return true;
		}
		// Enforce post editing capability for dashboard changes
		return user_can( $user_id, 'edit_posts' );
	}
	
}