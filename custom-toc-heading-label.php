<?php
/**
 * Plugin Name: Custom ToC Heading Label
 * Description: Adds a custom heading label field to Gutenberg heading blocks using the "data-heading-label" custom attribute.
 * Version: 1.0.1
 * Author: Diego Marigno
 * License: GPL v2 or later
 * Text Domain: custom-toc-heading-label
 */

if (!defined('ABSPATH')) {
    exit;
}

const CUSTOM_TOC_HEADING_LABEL_SCRIPT_HANDLE = 'custom-toc-heading-label';
const CUSTOM_TOC_HEADING_LABEL_VERSION = '1.0.1';

function custom_toc_heading_label_script_url(): string {
    return plugins_url('build/index.js', __FILE__);
}

function custom_toc_heading_label_script_dependencies(): array {
    return array(
        'react',
        'wp-block-editor',
        'wp-components',
        'wp-compose',
        'wp-element',
        'wp-hooks',
    );
}

function custom_toc_heading_label_script_register(): void {
    wp_register_script(
        CUSTOM_TOC_HEADING_LABEL_SCRIPT_HANDLE,
        custom_toc_heading_label_script_url(),
        custom_toc_heading_label_script_dependencies(),
        CUSTOM_TOC_HEADING_LABEL_VERSION
    );
}
add_action('init', 'custom_toc_heading_label_script_register');

function custom_toc_heading_label_editor_assets(): void {
    wp_enqueue_script(CUSTOM_TOC_HEADING_LABEL_SCRIPT_HANDLE);
}
add_action('enqueue_block_editor_assets', 'custom_toc_heading_label_editor_assets');
