<?php
/**
 * REST collection-query filters for the Recipe CPT.
 *
 * Adds server-side query parameters to /wp/v2/recipes that modify the
 * underlying WP_Query (e.g. total_time_max, calories_max, ingredient),
 * without introducing a separate custom endpoint.
 *
 * @package Fresh_Bites_Core
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // No direct access.
}

class Fresh_Bites_Recipe_Rest_Filters {

	const POST_TYPE = 'recipe';
	const INGREDIENT_TAXONOMY = 'recipe_ingredient';

	/**
	 * Hook everything up.
	 */
	public function register() {
		add_filter( 'rest_' . self::POST_TYPE . '_collection_params', array( $this, 'add_collection_params' ), 10, 2 );
		add_filter( 'rest_' . self::POST_TYPE . '_query', array( $this, 'filter_query_args' ), 10, 2 );
	}

	/**
	 * Register the `total_time_max`, `calories_max` and `ingredient`
	 * query parameters on the collection schema.
	 *
	 * @param array        $query_params JSON Schema-style collection params.
	 * @param WP_Post_Type $post_type    Post type object.
	 * @return array
	 */
	public function add_collection_params( $query_params, $post_type ) {
		$query_params['total_time_max'] = array(
			'description'       => __( 'Limit results to recipes with a total_time less than or equal to this value (minutes).', 'fresh-bites-core' ),
			'type'               => 'integer',
			'minimum'            => 0,
			'sanitize_callback'  => 'absint',
			'validate_callback'  => array( $this, 'validate_total_time_max' ),
		);

		$query_params['calories_max'] = array(
			'description'       => __( 'Limit results to recipes with calories less than or equal to this value (kcal).', 'fresh-bites-core' ),
			'type'               => 'integer',
			'minimum'            => 0,
			'sanitize_callback'  => 'absint',
			'validate_callback'  => array( $this, 'validate_calories_max' ),
		);

		$query_params['ingredient'] = array(
			'description'       => __( 'Limit results to recipes containing this ingredient (matched against the recipe_ingredient taxonomy).', 'fresh-bites-core' ),
			'type'               => 'string',
			'sanitize_callback'  => 'sanitize_text_field',
			'validate_callback'  => array( $this, 'validate_ingredient' ),
		);

		return $query_params;
	}

	/**
	 * Validate that total_time_max is a non-negative integer.
	 *
	 * @param mixed           $value   Raw parameter value.
	 * @param WP_REST_Request $request Request object.
	 * @param string          $param   Parameter name.
	 * @return true|WP_Error
	 */
	public function validate_total_time_max( $value, $request, $param ) {
		return $this->validate_non_negative_integer( $value, $param );
	}

	/**
	 * Validate that calories_max is a non-negative integer.
	 *
	 * @param mixed           $value   Raw parameter value.
	 * @param WP_REST_Request $request Request object.
	 * @param string          $param   Parameter name.
	 * @return true|WP_Error
	 */
	public function validate_calories_max( $value, $request, $param ) {
		return $this->validate_non_negative_integer( $value, $param );
	}

	/**
	 * Validate that ingredient is a non-empty string that normalizes to
	 * a usable taxonomy slug.
	 *
	 * @param mixed           $value   Raw parameter value.
	 * @param WP_REST_Request $request Request object.
	 * @param string          $param   Parameter name.
	 * @return true|WP_Error
	 */
	public function validate_ingredient( $value, $request, $param ) {
		if ( ! is_string( $value ) || '' === trim( $value ) ) {
			return new WP_Error(
				'rest_invalid_param',
				sprintf(
					/* translators: %s: parameter name. */
					__( '%s must be a non-empty string.', 'fresh-bites-core' ),
					$param
				),
				array( 'status' => 400 )
			);
		}

		if ( '' === $this->normalize_ingredient_to_slug( $value ) ) {
			return new WP_Error(
				'rest_invalid_param',
				sprintf(
					/* translators: %s: parameter name. */
					__( '%s does not resolve to a valid ingredient value.', 'fresh-bites-core' ),
					$param
				),
				array( 'status' => 400 )
			);
		}

		return true;
	}

	/**
	 * Shared non-negative integer validation used by both max-value params.
	 *
	 * @param mixed  $value Raw parameter value.
	 * @param string $param Parameter name.
	 * @return true|WP_Error
	 */
	private function validate_non_negative_integer( $value, $param ) {
		if ( ! is_numeric( $value ) || (string) (int) $value !== (string) $value || (int) $value < 0 ) {
			return new WP_Error(
				'rest_invalid_param',
				sprintf(
					/* translators: %s: parameter name. */
					__( '%s must be a non-negative integer.', 'fresh-bites-core' ),
					$param
				),
				array( 'status' => 400 )
			);
		}

		return true;
	}

	/**
	 * Normalize a raw ingredient value into the slug form used by the
	 * recipe_ingredient taxonomy, which is synchronized as lowercase.
	 *
	 * @param string $value Raw ingredient value.
	 * @return string Normalized slug, or empty string if nothing usable remains.
	 */
	private function normalize_ingredient_to_slug( $value ) {
		$value = strtolower( (string) $value );
		$value = preg_replace( '/\s+/', ' ', $value );
		$value = trim( $value );

		if ( '' === $value ) {
			return '';
		}

		return sanitize_title( $value );
	}

	/**
	 * Modify the WP_Query args for the recipes collection when
	 * total_time_max, calories_max and/or ingredient are supplied.
	 *
	 * @param array           $args    WP_Query args.
	 * @param WP_REST_Request $request Request object.
	 * @return array
	 */
	public function filter_query_args( $args, $request ) {
		$meta_query = isset( $args['meta_query'] ) && is_array( $args['meta_query'] ) ? $args['meta_query'] : array();

		$total_time_max = $request->get_param( 'total_time_max' );
		if ( null !== $total_time_max && '' !== $total_time_max ) {
			$meta_query[] = array(
				'key'     => 'total_time',
				'value'   => absint( $total_time_max ),
				'compare' => '<=',
				'type'    => 'NUMERIC',
			);
		}

		$calories_max = $request->get_param( 'calories_max' );
		if ( null !== $calories_max && '' !== $calories_max ) {
			$meta_query[] = array(
				'key'     => 'calories',
				'value'   => absint( $calories_max ),
				'compare' => '<=',
				'type'    => 'NUMERIC',
			);
		}

		if ( ! empty( $meta_query ) ) {
			$args['meta_query'] = $meta_query; // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
		}

		$ingredient = $request->get_param( 'ingredient' );
		if ( null !== $ingredient && '' !== $ingredient ) {
			$ingredient_slug = $this->normalize_ingredient_to_slug( $ingredient );

			if ( '' !== $ingredient_slug ) {
				$tax_query = isset( $args['tax_query'] ) && is_array( $args['tax_query'] ) ? $args['tax_query'] : array();

				$tax_query[] = array(
					'taxonomy' => self::INGREDIENT_TAXONOMY,
					'field'    => 'slug',
					'terms'    => array( $ingredient_slug ),
				);

				$args['tax_query'] = $tax_query; // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
			}
		}

		return $args;
	}
}