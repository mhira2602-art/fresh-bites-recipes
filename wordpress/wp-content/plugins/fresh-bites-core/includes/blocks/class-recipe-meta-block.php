<?php
/**
 * Registers the fresh-bites/recipe-meta dynamic block.
 *
 * @package FreshBitesCore
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Fresh_Bites_Recipe_Meta_Block {

	public function register() {
		add_action( 'init', array( $this, 'register_block' ), 10 );
	}

	public function register_block() {
		wp_register_script(
			'fresh-bites-recipe-meta-edit',
			FRESH_BITES_CORE_URL . 'blocks/recipe_meta/edit.js',
			array( 'wp-blocks', 'wp-element', 'wp-block-editor' ),
			FRESH_BITES_CORE_VERSION,
			true
		);

		register_block_type(
			FRESH_BITES_CORE_DIR . 'blocks/recipe_meta',
			array(
				'editor_script' => 'fresh-bites-recipe-meta-edit',
			)
		);
	}
}