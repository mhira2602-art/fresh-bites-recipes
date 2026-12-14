( function ( blocks, element, blockEditor ) {
	var el = element.createElement;
	var useBlockProps = blockEditor.useBlockProps;

	blocks.registerBlockType( 'fresh-bites/recipe-meta', {
		edit: function () {
			var blockProps = useBlockProps();

			return el(
				'div',
				blockProps,
				el(
					'p',
					{ style: { fontStyle: 'italic', opacity: 0.7 } },
					'Recipe Meta (rendered dynamically on the front end)'
				)
			);
		},

		// Dynamic block: no save() markup is stored; render.php produces
		// the front-end output at request time.
		save: function () {
			return null;
		},
	} );
} )( window.wp.blocks, window.wp.element, window.wp.blockEditor );