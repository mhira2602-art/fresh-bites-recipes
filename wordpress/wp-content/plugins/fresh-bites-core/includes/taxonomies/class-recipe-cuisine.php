<?php
/**
 * Registers the Recipe Cuisine taxonomy.
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Fresh_Bites_Recipe_Cuisine
 *
 * Handles registration of the 'recipe_cuisine' taxonomy.
 */
class Fresh_Bites_Recipe_Cuisine {

	/**
	 * Taxonomy key.
	 *
	 * @var string
	 */
	const TAXONOMY = 'recipe_cuisine';

	/**
	 * Hook registration into WordPress.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'init', array( $this, 'register_taxonomy' ),10 );
	}

	/**
	 * Registers the 'recipe_cuisine' taxonomy.
	 *
	 * @return void
	 */
	public function register_taxonomy() {

		$labels = array(
			'name'                       => _x( 'Recipe Cuisines', 'Taxonomy general name', 'fresh-bites-core' ),
			'singular_name'              => _x( 'Recipe Cuisine', 'Taxonomy singular name', 'fresh-bites-core' ),
			'menu_name'                  => __( 'Cuisines', 'fresh-bites-core' ),
			'all_items'                  => __( 'All Cuisines', 'fresh-bites-core' ),
			'parent_item'                => __( 'Parent Cuisine', 'fresh-bites-core' ),
			'parent_item_colon'          => __( 'Parent Cuisine:', 'fresh-bites-core' ),
			'new_item_name'              => __( 'New Cuisine Name', 'fresh-bites-core' ),
			'add_new_item'               => __( 'Add New Cuisine', 'fresh-bites-core' ),
			'edit_item'                  => __( 'Edit Cuisine', 'fresh-bites-core' ),
			'update_item'                => __( 'Update Cuisine', 'fresh-bites-core' ),
			'view_item'                  => __( 'View Cuisine', 'fresh-bites-core' ),
			'search_items'               => __( 'Search Cuisines', 'fresh-bites-core' ),
			'not_found'                  => __( 'No cuisines found.', 'fresh-bites-core' ),
			'no_terms'                   => __( 'No cuisines', 'fresh-bites-core' ),
			'items_list_navigation'      => __( 'Cuisines list navigation', 'fresh-bites-core' ),
			'items_list'                 => __( 'Cuisines list', 'fresh-bites-core' ),
		);

		$args = array(
			'labels'             => $labels,
			'hierarchical'       => false,
			'public'             => true,
			'publicly_queryable' => true,
			'show_ui'            => true,
			'show_admin_column'  => true,
			'show_in_nav_menus'  => true,
			'show_tagcloud'      => false,
			'query_var'          => true,
			'rewrite'            => array(
				'slug'       => 'recipe-cuisine',
				'with_front' => false,
			),
			'show_in_rest'       => true,
			'rest_base'          => 'recipe-cuisines',
		);

		register_taxonomy( self::TAXONOMY, array( 'recipe' ), $args );
	}
}