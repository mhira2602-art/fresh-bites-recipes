<?php
/**
 * Adds a Media Library image field to the Recipe Category taxonomy and
 * exposes it in REST as `image_url`.
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Fresh_Bites_Recipe_Category_Image
 */
class Fresh_Bites_Recipe_Category_Image {

	/**
	 * Taxonomy key (must match Fresh_Bites_Recipe_Category::TAXONOMY).
	 *
	 * @var string
	 */
	const TAXONOMY = 'recipe_category';

	/**
	 * Term meta key storing the attachment ID.
	 *
	 * @var string
	 */
	const META_KEY = 'image_id';

	/**
	 * Form field name.
	 *
	 * @var string
	 */
	const FIELD_NAME = 'fb_recipe_category_image_id';

	/**
	 * Nonce action and field name.
	 *
	 * @var string
	 */
	const NONCE_ACTION = 'fresh_bites_save_recipe_category_image';
	const NONCE_NAME   = 'fresh_bites_recipe_category_image_nonce';

	/**
	 * Hook registration into WordPress.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'init', array( $this, 'register_term_meta' ), 20 );

		add_action( self::TAXONOMY . '_add_form_fields', array( $this, 'render_add_field' ) );
		add_action( self::TAXONOMY . '_edit_form_fields', array( $this, 'render_edit_field' ), 10, 2 );

		add_action( 'created_' . self::TAXONOMY, array( $this, 'save_image' ) );
		add_action( 'edited_' . self::TAXONOMY, array( $this, 'save_image' ) );

		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
		add_action( 'rest_api_init', array( $this, 'register_rest_field' ) );
	}

	/**
	 * Registers the term meta that stores the attachment ID.
	 *
	 * Not exposed through REST as raw meta; the public output is `image_url`.
	 *
	 * @return void
	 */
	public function register_term_meta() {
		register_term_meta(
			self::TAXONOMY,
			self::META_KEY,
			array(
				'type'              => 'integer',
				'description'       => __( 'Attachment ID of the category image.', 'fresh-bites-core' ),
				'single'            => true,
				'show_in_rest'      => false,
				'sanitize_callback' => 'absint',
				'auth_callback'     => array( $this, 'auth_callback' ),
			)
		);
	}

	/**
	 * Authorizes writes to the image term meta.
	 *
	 * @param bool   $allowed  Whether the user can edit the meta.
	 * @param string $meta_key Meta key.
	 * @param int    $term_id  Term ID.
	 * @return bool
	 */
	public function auth_callback( $allowed, $meta_key, $term_id ) {
		return current_user_can( 'edit_term', $term_id );
	}

	/**
	 * Renders the field on the "Add New Category" screen.
	 *
	 * @param string $taxonomy Taxonomy slug.
	 * @return void
	 */
	public function render_add_field( $taxonomy ) {
		?>
		<div class="form-field term-image-wrap">
			<label><?php esc_html_e( 'Image', 'fresh-bites-core' ); ?></label>
			<?php $this->render_field_controls( 0 ); ?>
		</div>
		<?php
	}

	/**
	 * Renders the field on the "Edit Category" screen.
	 *
	 * @param WP_Term $term     Current term.
	 * @param string  $taxonomy Taxonomy slug.
	 * @return void
	 */
	public function render_edit_field( $term, $taxonomy ) {
		$image_id = (int) get_term_meta( $term->term_id, self::META_KEY, true );
		?>
		<tr class="form-field term-image-wrap">
			<th scope="row"><label><?php esc_html_e( 'Image', 'fresh-bites-core' ); ?></label></th>
			<td><?php $this->render_field_controls( $image_id ); ?></td>
		</tr>
		<?php
	}

	/**
	 * Shared markup for the image picker controls.
	 *
	 * @param int $image_id Current attachment ID (0 if none).
	 * @return void
	 */
	private function render_field_controls( $image_id ) {
		$has_image = $image_id && wp_attachment_is_image( $image_id );

		wp_nonce_field( self::NONCE_ACTION, self::NONCE_NAME, false );
		?>
		<div class="fb-category-image-field">
			<input type="hidden" class="fb-category-image-id" name="<?php echo esc_attr( self::FIELD_NAME ); ?>" value="<?php echo $has_image ? esc_attr( $image_id ) : ''; ?>" />

			<div class="fb-category-image-preview" style="margin-bottom:8px;">
				<?php
				if ( $has_image ) {
					echo wp_get_attachment_image( $image_id, 'thumbnail', false, array( 'style' => 'max-width:150px;height:auto;' ) );
				}
				?>
			</div>

			<button type="button" class="button fb-category-image-select">
				<?php echo $has_image ? esc_html__( 'Replace image', 'fresh-bites-core' ) : esc_html__( 'Select image', 'fresh-bites-core' ); ?>
			</button>
			<button type="button" class="button fb-category-image-remove"<?php echo $has_image ? '' : ' style="display:none;"'; ?>>
				<?php esc_html_e( 'Remove image', 'fresh-bites-core' ); ?>
			</button>
		</div>
		<?php
	}

	/**
	 * Saves the image ID when a category is created or edited.
	 *
	 * @param int $term_id Term ID.
	 * @return void
	 */
	public function save_image( $term_id ) {
		if ( ! isset( $_POST[ self::NONCE_NAME ] ) ||
			! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST[ self::NONCE_NAME ] ) ), self::NONCE_ACTION ) ) {
			return;
		}

		if ( ! current_user_can( 'edit_term', $term_id ) ) {
			return;
		}

		// Field absent (e.g. quick edit): leave existing value untouched.
		if ( ! isset( $_POST[ self::FIELD_NAME ] ) ) {
			return;
		}

		$image_id = absint( wp_unslash( $_POST[ self::FIELD_NAME ] ) );

		if ( 0 === $image_id ) {
			delete_term_meta( $term_id, self::META_KEY );
			return;
		}

		// Ignore IDs that are not real image attachments.
		if ( ! wp_attachment_is_image( $image_id ) ) {
			return;
		}

		update_term_meta( $term_id, self::META_KEY, $image_id );
	}

	/**
	 * Loads the media modal and picker script on Recipe Category screens only.
	 *
	 * @param string $hook_suffix Current admin page.
	 * @return void
	 */
	public function enqueue_assets( $hook_suffix ) {
		if ( ! in_array( $hook_suffix, array( 'edit-tags.php', 'term.php' ), true ) ) {
			return;
		}

		$screen = get_current_screen();
		if ( ! $screen || self::TAXONOMY !== $screen->taxonomy ) {
			return;
		}

		wp_enqueue_media();

		wp_enqueue_script(
			'fresh-bites-recipe-category-image',
			FRESH_BITES_CORE_URL . 'assets/js/recipe-category-image.js',
			array( 'jquery', 'media-editor' ),
			FRESH_BITES_CORE_VERSION,
			true
		);

		wp_localize_script(
			'fresh-bites-recipe-category-image',
			'freshBitesCategoryImage',
			array(
				'frameTitle'  => __( 'Select category image', 'fresh-bites-core' ),
				'frameButton' => __( 'Use this image', 'fresh-bites-core' ),
				'selectText'  => __( 'Select image', 'fresh-bites-core' ),
				'replaceText' => __( 'Replace image', 'fresh-bites-core' ),
			)
		);
	}

	/**
	 * Adds `image_url` to the recipe-categories REST response.
	 *
	 * @return void
	 */
	public function register_rest_field() {
		register_rest_field(
			self::TAXONOMY,
			'image_url',
			array(
				'get_callback' => array( $this, 'get_image_url' ),
				'schema'       => array(
					'description' => __( 'URL of the category image, or null if none.', 'fresh-bites-core' ),
					'type'        => array( 'string', 'null' ),
					'format'      => 'uri',
					'context'     => array( 'view', 'edit', 'embed' ),
					'readonly'    => true,
				),
			)
		);
	}

	/**
	 * REST get callback for `image_url`.
	 *
	 * @param array $term_data Prepared term data.
	 * @return string|null
	 */
	public function get_image_url( $term_data ) {
		$image_id = isset( $term_data['id'] ) ? (int) get_term_meta( $term_data['id'], self::META_KEY, true ) : 0;

		if ( ! $image_id || ! wp_attachment_is_image( $image_id ) ) {
			return null;
		}

		$url = wp_get_attachment_image_url( $image_id, 'full' );

		return $url ? esc_url_raw( $url ) : null;
	}
}