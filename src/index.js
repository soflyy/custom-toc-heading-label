const { addFilter } = wp.hooks;
const { createHigherOrderComponent } = wp.compose;
const { Fragment } = wp.element;
const { InspectorAdvancedControls } = wp.blockEditor;
const { TextControl } = wp.components;

// Add custom attribute
addFilter(
    'blocks.registerBlockType',
    'custom-toc-text/add-toc-attribute',
    (settings, name) => {
        if (name !== 'core/heading') {
            return settings;
        }

        return {
            ...settings,
            attributes: {
                ...settings.attributes,
                tocText: {
                    type: 'string',
                    source: 'attribute',
                    attribute: 'data-toc-text',
                    selector: 'h1,h2,h3,h4,h5,h6',
                },
            },
        };
    }
);

// Add custom control
const withInspectorControls = createHigherOrderComponent((BlockEdit) => {
    return (props) => {
        if (props.name !== 'core/heading') {
            return <BlockEdit {...props} />;
        }

        const { attributes, setAttributes } = props;

        return (
            <Fragment>
                <BlockEdit {...props} />
                <InspectorAdvancedControls>
                    <TextControl
                        label="Custom TOC Text"
                        value={attributes.tocText || ''}
                        onChange={(value) => setAttributes({ tocText: value })}
                        help="Custom text to display in table of contents"
                    />
                </InspectorAdvancedControls>
            </Fragment>
        );
    };
}, 'withInspectorControls');

addFilter(
    'editor.BlockEdit',
    'custom-toc-text/add-inspector-controls',
    withInspectorControls
);

// Add the attribute to save
addFilter(
    'blocks.getSaveContent.extraProps',
    'custom-toc-text/save-toc-text',
    (extraProps, blockType, attributes) => {
        if (blockType.name !== 'core/heading') {
            return extraProps;
        }

        if (attributes.tocText) {
            extraProps['data-toc-text'] = attributes.tocText;
        }

        return extraProps;
    }
);