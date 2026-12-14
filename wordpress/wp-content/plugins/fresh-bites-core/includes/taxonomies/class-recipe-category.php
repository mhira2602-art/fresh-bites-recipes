<?php
/**
 * Registers the Recipe Category taxonomy.
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Fresh_Bites_Recipe_Category
 *
 * Handles registration of the 'recipe_category' taxonomy.
 */
class Fresh_Bites_Recipe_Category {

	/**
	 * Taxonomy key.
	 *
	 * @var string
	 */
	const TAXONOMY = 'recipe_category';

	/**
	 * Hook registration into WordPress.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'init', array( $this, 'register_taxonomy' ),10 );
	}

	/**
	 * Registers the 'recipe_category' taxonomy.
	 *
	 * @return void
	 */
	public function register_taxonomy() {

		$labels = array(
			'name'                       => _x( 'Recipe Categories', 'Taxonomy general name', 'fresh-bites-core' ),
			'singular_name'              => _x( 'Recipe Category', 'Taxonomy singular name', 'fresh-bites-core' ),
			'menu_name'                  => __( 'Categories', 'fresh-bites-core' ),
			'all_items'                  => __( 'All Categories', 'fresh-bites-core' ),
			'parent_item'                => __( 'Parent Category', 'fresh-bites-core' ),
			'parent_item_colon'          => __( 'Parent Category:', 'fresh-bites-core' ),
			'new_item_name'              => __( 'New Category Name', 'fresh-bites-core' ),
			'add_new_item'               => __( 'Add New Category', 'fresh-bites-core' ),
			'edit_item'                  => __( 'Edit Category', 'fresh-bites-core' ),
			'update_item'                => __( 'Update Category', 'fresh-bites-core' ),
			'view_item'                  => __( 'View Category', 'fresh-bites-core' ),
			'search_items'               => __( 'Search Categories', 'fresh-bites-core' ),
			'not_found'                  => __( 'No categories found.', 'fresh-bites-core' ),
			'no_terms'                   => __( 'No categories', 'fresh-bites-core' ),
			'items_list_navigation'      => __( 'Categories list navigation', 'fresh-bites-core' ),
			'items_list'                 => __( 'Categories list', 'fresh-bites-core' ),
		);

		$args = array(
			'labels'             => $labels,
			'hierarchical'       => true,
			'public'             => true,
			'publicly_queryable' => true,
			'show_ui'            => true,
			'show_admin_column'  => true,
			'show_in_nav_menus'  => true,
			'show_tagcloud'      => false,
			'query_var'          => true,
			'rewrite'            => array(
				'slug'       => 'recipe-category',
				'with_front' => false,
			),
			'show_in_rest'       => true,
			'rest_base'          => 'recipe-categories',
		);

		register_taxonomy( self::TAXONOMY, array( 'recipe' ), $args );
	}
}