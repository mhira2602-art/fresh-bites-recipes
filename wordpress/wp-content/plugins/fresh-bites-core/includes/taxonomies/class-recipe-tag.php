<?php
/**
 * Registers the Recipe Tag taxonomy.
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Fresh_Bites_Recipe_Tag
 *
 * Handles registration of the 'recipe_tag' taxonomy.
 */
class Fresh_Bites_Recipe_Tag {

	/**
	 * Taxonomy key.
	 *
	 * @var string
	 */
	const TAXONOMY = 'recipe_tag';

	/**
	 * Hook registration into WordPress.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'init', array( $this, 'register_taxonomy' ),10 );
	}

	/**
	 * Registers the 'recipe_tag' taxonomy.
	 *
	 * @return void
	 */
	public function register_taxonomy() {

		$labels = array(
			'name'                       => _x( 'Recipe Tags', 'Taxonomy general name', 'fresh-bites-core' ),
			'singular_name'              => _x( 'Recipe Tag', 'Taxonomy singular name', 'fresh-bites-core' ),
			'menu_name'                  => __( 'Tags', 'fresh-bites-core' ),
			'all_items'                  => __( 'All Tags', 'fresh-bites-core' ),
			'new_item_name'              => __( 'New Tag Name', 'fresh-bites-core' ),
			'add_new_item'               => __( 'Add New Tag', 'fresh-bites-core' ),
			'edit_item'                  => __( 'Edit Tag', 'fresh-bites-core' ),
			'update_item'                => __( 'Update Tag', 'fresh-bites-core' ),
			'view_item'                  => __( 'View Tag', 'fresh-bites-core' ),
			'separate_items_with_commas' => __( 'Separate tags with commas', 'fresh-bites-core' ),
			'add_or_remove_items'        => __( 'Add or remove tags', 'fresh-bites-core' ),
			'choose_from_most_used'      => __( 'Choose from the most used tags', 'fresh-bites-core' ),
			'search_items'               => __( 'Search Tags', 'fresh-bites-core' ),
			'not_found'                  => __( 'No tags found.', 'fresh-bites-core' ),
			'no_terms'                   => __( 'No tags', 'fresh-bites-core' ),
			'items_list_navigation'      => __( 'Tags list navigation', 'fresh-bites-core' ),
			'items_list'                 => __( 'Tags list', 'fresh-bites-core' ),
		);

		$args = array(
			'labels'             => $labels,
			'hierarchical'       => false,
			'public'             => true,
			'publicly_queryable' => true,
			'show_ui'            => true,
			'show_admin_column'  => true,
			'show_in_nav_menus'  => true,
			'show_tagcloud'      => true,
			'query_var'          => true,
			'rewrite'            => array(
				'slug'       => 'recipe-tag',
				'with_front' => false,
			),
			'show_in_rest'       => true,
			'rest_base'          => 'recipe-tags',
		);

		register_taxonomy( self::TAXONOMY, array( 'recipe' ), $args );
	}
}