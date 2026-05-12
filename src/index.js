const { addFilter } = wp.hooks;
const { createHigherOrderComponent } = wp.compose;
const { Fragment } = wp.element;
const { InspectorAdvancedControls } = wp.blockEditor;
const { TextControl } = wp.components;

const PLUGIN_SLUG = 'custom-toc-heading-label';
const HEADING_BLOCK_NAME = 'core/heading';
const HEADING_LABEL_KEY = 'headingLabel';
const HEADING_LABEL_ATTRIBUTE = 'data-heading-label';
const HEADING_SELECTOR = 'h1,h2,h3,h4,h5,h6';

const Nothing = () => ( {
	fold: ( fallback ) => fallback,
	map: () => Nothing(),
} );

const Just = ( value ) => ( {
	fold: ( fallback, mapper ) => mapper( value ),
	map: ( mapper ) => Just( mapper( value ) ),
} );

const Maybe = ( value ) =>
	value === undefined || value === null || value === ''
		? Nothing()
		: Just( value );

const isHeadingBlock = ( name ) => name === HEADING_BLOCK_NAME;

const headingLabelAttribute = () => ( {
	type: 'string',
	source: 'attribute',
	attribute: HEADING_LABEL_ATTRIBUTE,
	selector: HEADING_SELECTOR,
} );

const addHeadingLabelAttribute = ( settings ) => ( {
	...settings,
	attributes: {
		...settings.attributes,
		[ HEADING_LABEL_KEY ]: headingLabelAttribute(),
	},
} );

const registerHeadingLabelAttribute = ( settings, name ) =>
	isHeadingBlock( name ) ? addHeadingLabelAttribute( settings ) : settings;

const getHeadingLabel = ( attributes ) =>
	Maybe( attributes[ HEADING_LABEL_KEY ] ).fold( '', ( value ) => value );

const setHeadingLabel = ( setAttributes ) => ( value ) => {
	setAttributes( { [ HEADING_LABEL_KEY ]: value } );
};

const withHeadingLabelProp = ( extraProps, attributes ) =>
	Maybe( attributes[ HEADING_LABEL_KEY ] ).fold(
		extraProps,
		( headingLabel ) => ( {
			...extraProps,
			[ HEADING_LABEL_ATTRIBUTE ]: headingLabel,
		} )
	);

addFilter(
	'blocks.registerBlockType',
	`${ PLUGIN_SLUG }/add-heading-label-attribute`,
	registerHeadingLabelAttribute
);

const withInspectorControls = createHigherOrderComponent( ( BlockEdit ) => {
	return ( props ) => {
		if ( ! isHeadingBlock( props.name ) ) {
			return <BlockEdit { ...props } />;
		}

		const { attributes, setAttributes } = props;

		return (
			<Fragment>
				<BlockEdit { ...props } />
				<InspectorAdvancedControls>
					<TextControl
						label="Custom ToC Heading Label"
						value={ getHeadingLabel( attributes ) }
						onChange={ setHeadingLabel( setAttributes ) }
						help="Custom heading label for table of contents output."
					/>
				</InspectorAdvancedControls>
			</Fragment>
		);
	};
}, 'withInspectorControls' );

addFilter(
	'editor.BlockEdit',
	`${ PLUGIN_SLUG }/add-inspector-controls`,
	withInspectorControls
);

addFilter(
	'blocks.getSaveContent.extraProps',
	`${ PLUGIN_SLUG }/save-heading-label`,
	( extraProps, blockType, attributes ) => {
		if ( ! isHeadingBlock( blockType.name ) ) {
			return extraProps;
		}

		return withHeadingLabelProp( extraProps, attributes );
	}
);
