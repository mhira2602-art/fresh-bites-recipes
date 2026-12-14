<?php
/**
 * Server-side render callback for the fresh-bites/recipe-meta block.
 *
 * @package Fresh_Bites_Core
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block default content.
 * @var WP_Block $block      Block instance, including context.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$post_id = isset( $block->context['postId'] )
	? absint( $block->context['postId'] )
	: 0;

if ( ! $post_id ) {
	return;
}

$prep_time  = get_post_meta( $post_id, 'prep_time', true );
$cook_time  = get_post_meta( $post_id, 'cook_time', true );
$total_time = get_post_meta( $post_id, 'total_time', true );
$calories   = get_post_meta( $post_id, 'calories', true );
$protein    = get_post_meta( $post_id, 'protein', true );
$carbohydrates = get_post_meta( $post_id, 'carbohydrates', true );
$fat = get_post_meta( $post_id, 'fat', true );
$fiber = get_post_meta( $post_id, 'fiber', true );

?>

<div <?php echo get_block_wrapper_attributes(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
	<ul>
		<li>
			<strong><?php esc_html_e( 'Prep Time:', 'fresh-bites-core' ); ?></strong>
			<?php echo esc_html( $prep_time ); ?> minutes
		</li>

		<li>
			<strong><?php esc_html_e( 'Cook Time:', 'fresh-bites-core' ); ?></strong>
			<?php echo esc_html( $cook_time ); ?> minutes
		</li>

		<li>
			<strong><?php esc_html_e( 'Total Time:', 'fresh-bites-core' ); ?></strong>
			<?php echo esc_html( $total_time ); ?> minutes
		</li>

		<li>
			<strong><?php esc_html_e( 'Calories:', 'fresh-bites-core' ); ?></strong>
			<?php echo esc_html( $calories ); ?> kcal
		</li>
		<li>
			<strong><?php esc_html_e( 'Protein:', 'fresh-bites-core' ); ?></strong>
			<?php echo esc_html( $protein ); ?> g
		</li>
		<li>
			<strong><?php esc_html_e( 'Carbohydrates:', 'fresh-bites-core' ); ?></strong>
			<?php echo esc_html( $carbohydrates ); ?> g
		</li>
		<li>
			<strong><?php esc_html_e( 'Fat:', 'fresh-bites-core' ); ?></strong>
			<?php echo esc_html( $fat ); ?> g
		</li>
		<li>
			<strong><?php esc_html_e( 'Fiber:', 'fresh-bites-core' ); ?></strong>
			<?php echo esc_html( $fiber ); ?> g
		</li>
	</ul>
</div>