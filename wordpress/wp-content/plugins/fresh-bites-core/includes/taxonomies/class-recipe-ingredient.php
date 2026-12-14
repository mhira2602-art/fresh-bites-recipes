<?php
/**
 * @package FreshBitesCore
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Fresh_Bites_Recipe_Ingredient {

	const TAXONOMY = 'recipe_ingredient';

	public function register() {
		add_action( 'init', array( $this, 'register_taxonomy' ), 10 );
	}

	public function register_taxonomy() {
		$labels = array(
			'name'                  => _x( 'Recipe Ingredients', 'Taxonomy general name', 'fresh-bites-core' ),
			'singular_name'         => _x( 'Recipe Ingredient', 'Taxonomy singular name', 'fresh-bites-core' ),
			'menu_name'             => __( 'Ingredients', 'fresh-bites-core' ),
			'all_items'             => __( 'All Ingredients', 'fresh-bites-core' ),
			'new_item_name'         => __( 'New Ingredient Name', 'fresh-bites-core' ),
			'add_new_item'          => __( 'Add New Ingredient', 'fresh-bites-core' ),
			'edit_item'             => __( 'Edit Ingredient', 'fresh-bites-core' ),
			'update_item'           => __( 'Update Ingredient', 'fresh-bites-core' ),
			'view_item'             => __( 'View Ingredient', 'fresh-bites-core' ),
			'search_items'          => __( 'Search Ingredients', 'fresh-bites-core' ),
			'not_found'             => __( 'No ingredients found.', 'fresh-bites-core' ),
			'no_terms'              => __( 'No ingredients', 'fresh-bites-core' ),
			'items_list_navigation' => __( 'Ingredients list navigation', 'fresh-bites-core' ),
			'items_list'            => __( 'Ingredients list', 'fresh-bites-core' ),
		);

		$args = array(
			'labels'             => $labels,
			'hierarchical'       => false,
			'public'             => true,
			'publicly_queryable' => true,
			'show_ui'            => false,
			'show_admin_column'  => false,
			'show_in_nav_menus'  => false,
			'show_tagcloud'      => false,
			'show_in_rest'       => true,
			'rest_base'          => 'recipe-ingredients',
			'query_var'          => true,
			'rewrite'            => array(
				'slug'       => 'recipe-ingredient',
				'with_front' => false,
			),
		);

		register_taxonomy( self::TAXONOMY, array( 'recipe' ), $args );
	}
}