<?php
/**
 * Admin meta box UI for Recipe meta fields.
 *
 * Renders and saves the existing meta keys registered in
 * class-recipe-meta.php. Does not register or redefine any meta.
 *
 * @package Fresh_Bites_Core
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // No direct access.
}

class Fresh_Bites_Recipe_Meta_Box {

	const NONCE_ACTION = 'fresh_bites_save_recipe_meta';
	const NONCE_NAME   = 'fresh_bites_recipe_meta_nonce';

	/**
	 * Hook everything up.
	 */
	public function register() {
		add_action( 'add_meta_boxes', array( $this, 'add_meta_boxes' ) );
		add_action( 'save_post_recipe', array( $this, 'save' ), 10, 2 );
	}

	/**
	 * Register the meta box on the Recipe edit screen.
	 */
	public function add_meta_boxes() {
		add_meta_box(
			'fresh_bites_recipe_details',
			__( 'Recipe Details', 'fresh-bites-core' ),
			array( $this, 'render' ),
			'recipe',
			'normal',
			'high'
		);
	}

	/**
	 * Render the meta box fields.
	 *
	 * @param WP_Post $post Current post object.
	 */
	public function render( $post ) {
		wp_nonce_field( self::NONCE_ACTION, self::NONCE_NAME );

		$prep_time    = get_post_meta( $post->ID, 'prep_time', true );
		$cook_time    = get_post_meta( $post->ID, 'cook_time', true );
		$total_time   = get_post_meta( $post->ID, 'total_time', true );

		$calories     = get_post_meta( $post->ID, 'calories', true );
		$protein      = get_post_meta( $post->ID, 'protein', true );
		$carbohydrates = get_post_meta( $post->ID, 'carbohydrates', true );
		$fat          = get_post_meta( $post->ID, 'fat', true );
		$fiber        = get_post_meta( $post->ID, 'fiber', true );

		$ingredients  = get_post_meta( $post->ID, 'ingredients', true );
		if ( ! is_array( $ingredients ) ) {
			$ingredients = array();
		}
		?>
		<style>
			.fb-meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; max-width: 700px; margin-bottom: 20px; }
			.fb-meta-grid label { display: block; font-weight: 600; margin-bottom: 4px; }
			.fb-meta-grid input[type="number"] { width: 100%; }
			.fb-section-title { margin-top: 0; }
			#fb-ingredients-table { width: 100%; max-width: 700px; border-collapse: collapse; margin-bottom: 10px; }
			#fb-ingredients-table th { text-align: left; padding: 4px 6px; }
			#fb-ingredients-table td { padding: 4px 6px; }
			#fb-ingredients-table input[type="text"],
			#fb-ingredients-table input[type="number"] { width: 100%; }
		</style>

		<h3 class="fb-section-title"><?php esc_html_e( 'Time', 'fresh-bites-core' ); ?></h3>
		<div class="fb-meta-grid">
			<div>
				<label for="fb_prep_time"><?php esc_html_e( 'Prep Time (minutes)', 'fresh-bites-core' ); ?></label>
				<input type="number" min="0" step="1" id="fb_prep_time" name="prep_time" value="<?php echo esc_attr( $prep_time ); ?>" />
			</div>
			<div>
				<label for="fb_cook_time"><?php esc_html_e( 'Cook Time (minutes)', 'fresh-bites-core' ); ?></label>
				<input type="number" min="0" step="1" id="fb_cook_time" name="cook_time" value="<?php echo esc_attr( $cook_time ); ?>" />
			</div>
			<div>
				<label for="fb_total_time"><?php esc_html_e( 'Total Time (minutes)', 'fresh-bites-core' ); ?></label>
				<input type="number" min="0" step="1" id="fb_total_time" name="total_time" value="<?php echo esc_attr( $total_time ); ?>" />
			</div>
		</div>

		<h3 class="fb-section-title"><?php esc_html_e( 'Nutrition', 'fresh-bites-core' ); ?></h3>
		<div class="fb-meta-grid">
			<div>
				<label for="fb_calories"><?php esc_html_e( 'Calories (kcal)', 'fresh-bites-core' ); ?></label>
				<input type="number" min="0" step="any" id="fb_calories" name="calories" value="<?php echo esc_attr( $calories ); ?>" />
			</div>
			<div>
				<label for="fb_protein"><?php esc_html_e( 'Protein (g)', 'fresh-bites-core' ); ?></label>
				<input type="number" min="0" step="any" id="fb_protein" name="protein" value="<?php echo esc_attr( $protein ); ?>" />
			</div>
			<div>
				<label for="fb_carbohydrates"><?php esc_html_e( 'Carbohydrates (g)', 'fresh-bites-core' ); ?></label>
				<input type="number" min="0" step="any" id="fb_carbohydrates" name="carbohydrates" value="<?php echo esc_attr( $carbohydrates ); ?>" />
			</div>
			<div>
				<label for="fb_fat"><?php esc_html_e( 'Fat (g)', 'fresh-bites-core' ); ?></label>
				<input type="number" min="0" step="any" id="fb_fat" name="fat" value="<?php echo esc_attr( $fat ); ?>" />
			</div>
			<div>
				<label for="fb_fiber"><?php esc_html_e( 'Fiber (g)', 'fresh-bites-core' ); ?></label>
				<input type="number" min="0" step="any" id="fb_fiber" name="fiber" value="<?php echo esc_attr( $fiber ); ?>" />
			</div>
		</div>

		<h3 class="fb-section-title"><?php esc_html_e( 'Ingredients', 'fresh-bites-core' ); ?></h3>
		<table id="fb-ingredients-table">
			<thead>
				<tr>
					<th style="width:15%;"><?php esc_html_e( 'Quantity', 'fresh-bites-core' ); ?></th>
					<th style="width:20%;"><?php esc_html_e( 'Unit', 'fresh-bites-core' ); ?></th>
					<th style="width:50%;"><?php esc_html_e( 'Ingredient', 'fresh-bites-core' ); ?></th>
					<th style="width:15%;"><?php esc_html_e( 'Remove', 'fresh-bites-core' ); ?></th>
				</tr>
			</thead>
			<tbody id="fb-ingredients-body">
				<?php if ( ! empty( $ingredients ) ) : ?>
					<?php foreach ( $ingredients as $ingredient ) :
						$quantity = isset( $ingredient['quantity'] ) ? $ingredient['quantity'] : '';
						$unit     = isset( $ingredient['unit'] ) ? $ingredient['unit'] : '';
						$name     = isset( $ingredient['name'] ) ? $ingredient['name'] : '';
						?>
						<tr class="fb-ingredient-row">
							<td><input type="number" step="any" min="0" name="ingredient_quantity[]" value="<?php echo esc_attr( $quantity ); ?>" /></td>
							<td><input type="text" name="ingredient_unit[]" value="<?php echo esc_attr( $unit ); ?>" /></td>
							<td><input type="text" name="ingredient_name[]" value="<?php echo esc_attr( $name ); ?>" /></td>
							<td><button type="button" class="button fb-remove-ingredient"><?php esc_html_e( 'Remove', 'fresh-bites-core' ); ?></button></td>
						</tr>
					<?php endforeach; ?>
				<?php endif; ?>
			</tbody>
		</table>
		<button type="button" class="button button-secondary" id="fb-add-ingredient"><?php esc_html_e( 'Add Ingredient', 'fresh-bites-core' ); ?></button>

		<script>
		( function() {
			var body   = document.getElementById( 'fb-ingredients-body' );
			var addBtn = document.getElementById( 'fb-add-ingredient' );

			function makeRow() {
				var tr = document.createElement( 'tr' );
				tr.className = 'fb-ingredient-row';
				tr.innerHTML =
					'<td><input type="number" step="any" min="0" name="ingredient_quantity[]" value="" /></td>' +
					'<td><input type="text" name="ingredient_unit[]" value="" /></td>' +
					'<td><input type="text" name="ingredient_name[]" value="" /></td>' +
					'<td><button type="button" class="button fb-remove-ingredient"><?php echo esc_js( __( 'Remove', 'fresh-bites-core' ) ); ?></button></td>';
				return tr;
			}

			addBtn.addEventListener( 'click', function() {
				body.appendChild( makeRow() );
			} );

			body.addEventListener( 'click', function( e ) {
				if ( e.target && e.target.classList.contains( 'fb-remove-ingredient' ) ) {
					var row = e.target.closest( 'tr' );
					if ( row ) {
						row.parentNode.removeChild( row );
					}
				}
			} );
		} )();
		</script>
		<?php
	}

	/**
	 * Save meta box data.
	 *
	 * @param int     $post_id Post ID.
	 * @param WP_Post $post    Post object.
	 */
	public function save( $post_id, $post ) {
		// Nonce check.
		if ( ! isset( $_POST[ self::NONCE_NAME ] ) ||
			! wp_verify_nonce( wp_unslash( $_POST[ self::NONCE_NAME ] ), self::NONCE_ACTION ) ) {
			return;
		}

		// Skip autosaves.
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}

		// Skip revisions.
		if ( wp_is_post_revision( $post_id ) ) {
			return;
		}

		// Post type guard (save_post_recipe already scopes this, kept as defense in depth).
		if ( ! isset( $post->post_type ) || 'recipe' !== $post->post_type ) {
			return;
		}

		// Capability check.
		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		// --- Time fields: non-negative integers. ---
		$time_fields = array( 'prep_time', 'cook_time', 'total_time' );
		foreach ( $time_fields as $field ) {
			if ( isset( $_POST[ $field ] ) ) {
				$value = absint( wp_unslash( $_POST[ $field ] ) );
				update_post_meta( $post_id, $field, $value );
			}
		}

		// --- Nutrition fields: non-negative numeric values. ---
		$nutrition_fields = array( 'calories', 'protein', 'carbohydrates', 'fat', 'fiber' );
		foreach ( $nutrition_fields as $field ) {
			if ( isset( $_POST[ $field ] ) ) {
				$value = floatval( wp_unslash( $_POST[ $field ] ) );
				$value = max( 0, $value );
				update_post_meta( $post_id, $field, $value );
			}
		}

		// --- Ingredients: array of { quantity, unit, name }. ---	
	$raw_quantities = isset( $_POST['ingredient_quantity'] )
	? (array) wp_unslash( $_POST['ingredient_quantity'] )
	: array();

$raw_units = isset( $_POST['ingredient_unit'] )
	? (array) wp_unslash( $_POST['ingredient_unit'] )
	: array();

$raw_names = isset( $_POST['ingredient_name'] )
	? (array) wp_unslash( $_POST['ingredient_name'] )
	: array();

$ingredients = array();

foreach ( $raw_names as $index => $name ) {
	$name = sanitize_text_field( $name );

	if ( '' === $name && empty( $raw_quantities[ $index ] ) && empty( $raw_units[ $index ] ) ) {
		continue;
	}

	$quantity = isset( $raw_quantities[ $index ] )
		? floatval( $raw_quantities[ $index ] )
		: 0;

	$quantity = max( 0, $quantity );

	$unit = isset( $raw_units[ $index ] )
		? sanitize_text_field( $raw_units[ $index ] )
		: '';

	$ingredients[] = array(
		'quantity' => $quantity,
		'unit'     => $unit,
		'name'     => $name,
	);
}

update_post_meta( $post_id, 'ingredients', $ingredients );
	}
}