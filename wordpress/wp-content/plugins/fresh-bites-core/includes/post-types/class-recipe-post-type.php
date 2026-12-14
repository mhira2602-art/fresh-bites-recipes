<?php
/**
 * Registers the Recipe custom post type.
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Fresh_Bites_Recipe_Post_Type
 *
 * Handles registration of the 'recipe' custom post type.
 */
class Fresh_Bites_Recipe_Post_Type {

	/**
	 * Post type key.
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
		add_action( 'init', array( $this, 'register_post_type' ),5 );
	}

	/**
	 * Registers the 'recipe' post type.
	 *
	 * @return void
	 */
	public function register_post_type() {

		$labels = array(
			'name'                  => _x( 'Recipes', 'Post type general name', 'fresh-bites-core' ),
			'singular_name'         => _x( 'Recipe', 'Post type singular name', 'fresh-bites-core' ),
			'menu_name'             => _x( 'Recipes', 'Admin Menu text', 'fresh-bites-core' ),
			'name_admin_bar'        => _x( 'Recipe', 'Add New on Toolbar', 'fresh-bites-core' ),
			'add_new'               => __( 'Add New', 'fresh-bites-core' ),
			'add_new_item'          => __( 'Add New Recipe', 'fresh-bites-core' ),
			'new_item'              => __( 'New Recipe', 'fresh-bites-core' ),
			'edit_item'             => __( 'Edit Recipe', 'fresh-bites-core' ),
			'view_item'             => __( 'View Recipe', 'fresh-bites-core' ),
			'view_items'            => __( 'View Recipes', 'fresh-bites-core' ),
			'all_items'             => __( 'All Recipes', 'fresh-bites-core' ),
			'search_items'          => __( 'Search Recipes', 'fresh-bites-core' ),
			'not_found'             => __( 'No recipes found.', 'fresh-bites-core' ),
			'not_found_in_trash'    => __( 'No recipes found in Trash.', 'fresh-bites-core' ),
			'archives'              => __( 'Recipe Archives', 'fresh-bites-core' ),
			'insert_into_item'      => __( 'Insert into recipe', 'fresh-bites-core' ),
			'uploaded_to_this_item' => __( 'Uploaded to this recipe', 'fresh-bites-core' ),
			'filter_items_list'     => __( 'Filter recipes list', 'fresh-bites-core' ),
			'items_list_navigation' => __( 'Recipes list navigation', 'fresh-bites-core' ),
			'items_list'            => __( 'Recipes list', 'fresh-bites-core' ),
		);

		$args = array(
			'labels'             => $labels,
			'public'             => true,
			'publicly_queryable' => true,
			'show_ui'            => true,
			'show_in_menu'       => true,
			'show_in_nav_menus'  => true,
			'show_in_admin_bar'  => true,
			'query_var'          => true,
			'has_archive'        => true,
			'hierarchical'       => false,
			'menu_position'      => 5,
			'menu_icon'          => 'dashicons-carrot',
			'supports'           => array( 'title', 'editor', 'excerpt', 'thumbnail', 'author' ),
			'rewrite'            => array(
				'slug'       => 'recipes',
				'with_front' => false,
			),
			'show_in_rest'       => true,
			'rest_base'          => 'recipes',
		);

		register_post_type( self::POST_TYPE, $args );
	}
}