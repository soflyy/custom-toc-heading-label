<?php
/**
 * Plugin Name: Custom TOC Text
 * Description: Adds a custom TOC text field to Gutenberg heading blocks, and validates the syntax for the "data-toc-text" custom attribute.
 * Version: 1.0.0
 * Author: Diego Marigno
 * License: GPL v2 or later
 */

if (!defined('ABSPATH')) {
    exit;
}

function custom_toc_text_script_register() {
    wp_register_script(
        'custom-toc-text',
        plugins_url('build/index.js', __FILE__),
        array('wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components')
    );
}
add_action('init', 'custom_toc_text_script_register');

function custom_toc_text_editor_assets() {
    wp_enqueue_script('custom-toc-text');
}
add_action('enqueue_block_editor_assets', 'custom_toc_text_editor_assets');