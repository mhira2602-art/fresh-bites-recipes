<?php
/**
 * Plugin Name:       Fresh Bites Core
 * Plugin URI:         https://example.com/fresh-bites-recipes
 * Description:       Core functionality for the Fresh Bites Recipes plugin, including the Recipe custom post type.
 * Version:            1.0.0
 * Requires at least: 6.0
 * Requires PHP:       7.4
 * Author:             Fresh Bites Recipes
 * Author URI:         https://example.com
 * License:            GPL v2 or later
 * License URI:        https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:        fresh-bites-core
 *
 * @package FreshBitesCore
 */

defined( 'ABSPATH' ) || exit;

/**
 * Plugin version.
 */
define( 'FRESH_BITES_CORE_VERSION', '1.0.0' );

/**
 * Plugin base directory path.
 */
define( 'FRESH_BITES_CORE_DIR', plugin_dir_path( __FILE__ ) );
define( 'FRESH_BITES_CORE_URL', plugin_dir_url( __FILE__ ) );

require_once FRESH_BITES_CORE_DIR . 'includes/post-types/class-recipe-post-type.php';
require_once FRESH_BITES_CORE_DIR . 'includes/taxonomies/class-recipe-category.php';
require_once FRESH_BITES_CORE_DIR . 'includes/taxonomies/class-recipe-cuisine.php';
require_once FRESH_BITES_CORE_DIR . 'includes/taxonomies/class-recipe-tag.php';
require_once FRESH_BITES_CORE_DIR . 'includes/meta/class-recipe-meta.php';
require_once FRESH_BITES_CORE_DIR . 'includes/admin/class-recipe-meta-box.php';
require_once FRESH_BITES_CORE_DIR . 'includes/rest/class-recipe-rest-filters.php';
require_once FRESH_BITES_CORE_DIR . 'includes/rest/class-auth-rest.php';
require_once FRESH_BITES_CORE_DIR . 'includes/newsletter/class-newsletter-subscription.php';
require_once FRESH_BITES_CORE_DIR . 'includes/taxonomies/class-recipe-ingredient.php';
require_once FRESH_BITES_CORE_DIR . 'includes/taxonomies/class-recipe-ingredient-sync.php';
require_once FRESH_BITES_CORE_DIR . 'includes/blocks/class-recipe-meta-block.php';
require_once FRESH_BITES_CORE_DIR . 'includes/taxonomies/class-recipe-category-image.php';

/**
 * Bootstraps the Recipe post type registration.
 *
 * @return void
 */
$recipe_post_type = new Fresh_Bites_Recipe_Post_Type();
$recipe_post_type->register();
$recipe_category = new Fresh_Bites_Recipe_Category();
$recipe_category->register();

$recipe_cuisine = new Fresh_Bites_Recipe_Cuisine();
$recipe_cuisine->register();

$recipe_tag = new Fresh_Bites_Recipe_Tag();
$recipe_tag->register();

$recipe_meta = new Fresh_Bites_Recipe_Meta();
$recipe_meta->register();

$fresh_bites_recipe_meta_box = new Fresh_Bites_Recipe_Meta_Box();
$fresh_bites_recipe_meta_box->register();

$fresh_bites_recipe_rest_filters = new Fresh_Bites_Recipe_Rest_Filters();
$fresh_bites_recipe_rest_filters->register();

$fresh_bites_auth_rest = new Fresh_Bites_Auth_Rest();
$fresh_bites_auth_rest->register();

$fresh_bites_newsletter_subscription = new Fresh_Bites_Newsletter_Subscription();
$fresh_bites_newsletter_subscription->register();

$fresh_bites_recipe_ingredient = new Fresh_Bites_Recipe_Ingredient();
$fresh_bites_recipe_ingredient->register();

$fresh_bites_recipe_ingredient_sync = new Fresh_Bites_Recipe_Ingredient_Sync();
$fresh_bites_recipe_ingredient_sync->register();

$fresh_bites_recipe_meta_block = new Fresh_Bites_Recipe_Meta_Block();
$fresh_bites_recipe_meta_block->register();

$fresh_bites_recipe_category_image = new Fresh_Bites_Recipe_Category_Image();
$fresh_bites_recipe_category_image->register();