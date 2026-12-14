<?php
/**
 * Synchronizes the recipe_ingredient taxonomy from the structured
 * `ingredients` post meta.
 *
 * The `ingredients` post meta remains the single source of truth for
 * ingredient data (quantity, unit, display name). This class derives
 * recipe_ingredient taxonomy terms from it purely as a search/filter
 * index, and keeps that index fully in sync on every save.
 *
 * @package FreshBitesCore
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Fresh_Bites_Recipe_Ingredient_Sync {

	const TAXONOMY = 'recipe_ingredient';

	/**
	 * Hook registration. Runs after the ingredients meta has been saved
	 * by Fresh_Bites_Recipe_Meta_Box::save(), which is hooked to the
	 * same action at priority 10.
	 */
	public function register() {
		add_action( 'save_post_recipe', array( $this, 'sync_terms' ), 20, 2 );
	}

	/**
	 * Fully synchronize recipe_ingredient terms from the ingredients meta.
	 *
	 * @param int     $post_id Post ID.
	 * @param WP_Post $post    Post object.
	 */
	public function sync_terms( $post_id, $post ) {
		// Skip autosaves.
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}

		// Skip revisions.
		if ( wp_is_post_revision( $post_id ) ) {
			return;
		}

		// Defense in depth; save_post_recipe already scopes this.
		if ( ! isset( $post->post_type ) || 'recipe' !== $post->post_type ) {
			return;
		}

		// Only sync for posts the current user is allowed to edit.
		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		$ingredients = get_post_meta( $post_id, 'ingredients', true );

		if ( ! is_array( $ingredients ) ) {
			$ingredients = array();
		}

		$term_names = $this->extract_normalized_names( $ingredients );

		// wp_set_object_terms() with $append = false performs a full
		// replace: any term not present in $term_names is removed from
		// this post's relationships, and any new name is created/reused
		// and attached. This satisfies "fully synchronized" including
		// the all-ingredients-removed case (empty array clears all terms).
		wp_set_object_terms( $post_id, $term_names, self::TAXONOMY, false );
	}

	/**
	 * Extract, sanitize and normalize ingredient names from the
	 * structured ingredients array, ignoring invalid/empty rows.
	 *
	 * Normalization (lowercase, trimmed, collapsed whitespace) applies
	 * only to the derived taxonomy term name/slug. The original
	 * ingredient display value in post meta is never touched here.
	 *
	 * @param array $ingredients Structured ingredients array.
	 * @return array Deduplicated, normalized term names.
	 */
	private function extract_normalized_names( $ingredients ) {
		$names = array();

		foreach ( $ingredients as $ingredient ) {
			if ( ! is_array( $ingredient ) || empty( $ingredient['name'] ) ) {
				continue;
			}

			$raw_name = (string) $ingredient['name'];
			$name     = sanitize_text_field( $raw_name );
			$name     = strtolower( $name );
			$name     = preg_replace( '/\s+/', ' ', $name );
			$name     = trim( $name );

			if ( '' === $name ) {
				continue;
			}

			$names[ $name ] = true; // Dedupe within this recipe.
		}

		return array_keys( $names );
	}
}