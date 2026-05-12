#!/usr/bin/env bash

set -Eeuo pipefail

PLUGIN_SLUG="custom-toc-heading-label"
PLUGIN_ENTRYPOINT="${PLUGIN_SLUG}.php"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STAGING_ROOT="${SCRIPT_DIR}/.release-build"
DIST_DIR="${STAGING_ROOT}/${PLUGIN_SLUG}"
RELEASE_DIR="${SCRIPT_DIR}/releases/build"

fail() {
	printf 'Error: %s\n' "$1" >&2
	exit 1
}

cleanup_staging() {
	if [ -d "$STAGING_ROOT" ]; then
		rm -rf "$STAGING_ROOT"
	fi
}

on_exit() {
	local status="$?"

	cleanup_staging

	if [ "$status" -ne 0 ]; then
		printf 'Build failed. Release staging was cleaned up.\n' >&2
	fi
}

require_command() {
	command -v "$1" >/dev/null 2>&1 || fail "Missing required command: $1"
}

require_release_commands() {
	require_command awk
	require_command du
	require_command find
	require_command grep
	require_command npm
	require_command rsync
	require_command unzip
	require_command zip
}

plugin_version() {
	awk '
		/^[[:space:]]*\* Version:/ {
			sub(/^[[:space:]]*\* Version:[[:space:]]*/, "")
			gsub(/[[:space:]]+$/, "")
			print
			exit
		}
	' "$PLUGIN_ENTRYPOINT"
}

install_dependencies() {
	if [ -x "node_modules/.bin/wp-scripts" ]; then
		return
	fi

	if [ -f "package-lock.json" ]; then
		npm ci
		return
	fi

	npm install
}

assert_build_asset() {
	[ -f "$1" ] || fail "Expected build asset is missing: $1"
}

build_assets() {
	printf 'Building WordPress block assets...\n'
	install_dependencies
	npm run build
	assert_build_asset "build/index.js"
	assert_build_asset "build/index.asset.php"
}

prepare_distribution() {
	printf 'Preparing plugin distribution files...\n'
	rm -rf "$STAGING_ROOT"
	mkdir -p "$DIST_DIR/build"
	rsync -a "$PLUGIN_ENTRYPOINT" "$DIST_DIR/"
	rsync -a build/ "$DIST_DIR/build/"
	find "$DIST_DIR" -name '.DS_Store' -delete
}

create_archive() {
	local archive_path="$1"

	printf 'Creating release archive...\n'
	mkdir -p "$RELEASE_DIR"
	rm -f "$archive_path"

	(
		cd "$STAGING_ROOT"
		zip -qr "$archive_path" "$PLUGIN_SLUG" -x "*.DS_Store" "*/Thumbs.db"
	)
}

archive_entries() {
	unzip -Z1 "$1"
}

assert_archive_contains() {
	local archive_path="$1"
	local entry="$2"

	archive_entries "$archive_path" | grep -Fxq "$entry" \
		|| fail "Archive is missing expected entry: $entry"
}

assert_archive_excludes() {
	local archive_path="$1"
	local pattern="$2"

	if archive_entries "$archive_path" | grep -Eq "$pattern"; then
		fail "Archive contains an excluded path matching: $pattern"
	fi
}

validate_archive() {
	local archive_path="$1"

	printf 'Validating archive contents...\n'
	assert_archive_contains "$archive_path" "${PLUGIN_SLUG}/${PLUGIN_ENTRYPOINT}"
	assert_archive_contains "$archive_path" "${PLUGIN_SLUG}/build/index.js"
	assert_archive_contains "$archive_path" "${PLUGIN_SLUG}/build/index.asset.php"
	assert_archive_excludes "$archive_path" '(^|/)node_modules/'
	assert_archive_excludes "$archive_path" '(^|/)src/'
	assert_archive_excludes "$archive_path" '(^|/)\.git/'
}

print_summary() {
	local archive_path="$1"
	local file_size

	file_size="$(du -sh "$archive_path" | awk '{ print $1 }')"
	printf 'Build completed successfully.\n'
	printf 'Distribution archive: %s\n' "$archive_path"
	printf 'Archive size: %s\n' "$file_size"
}

main() {
	local version
	local archive_path

	trap on_exit EXIT
	cd "$SCRIPT_DIR"
	require_release_commands
	[ -f "$PLUGIN_ENTRYPOINT" ] || fail "Plugin entrypoint not found: $PLUGIN_ENTRYPOINT"

	version="$(plugin_version)"
	[ -n "$version" ] || fail "Could not read plugin version from $PLUGIN_ENTRYPOINT"
	archive_path="${RELEASE_DIR}/${PLUGIN_SLUG}-${version}.zip"

	build_assets
	prepare_distribution
	create_archive "$archive_path"
	validate_archive "$archive_path"
	print_summary "$archive_path"
}

main "$@"
