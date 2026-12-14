( function ( $ ) {
	'use strict';

	var i18n = window.freshBitesCategoryImage || {};

	function setImage( $field, id, url ) {
		$field.find( '.fb-category-image-id' ).val( id );
		$field.find( '.fb-category-image-preview' ).html(
			url ? '<img src="' + url + '" style="max-width:150px;height:auto;" alt="" />' : ''
		);
		$field.find( '.fb-category-image-select' ).text( id ? i18n.replaceText : i18n.selectText );
		$field.find( '.fb-category-image-remove' ).toggle( !! id );
	}

	$( document ).on( 'click', '.fb-category-image-select', function ( e ) {
		e.preventDefault();

		var $field = $( this ).closest( '.fb-category-image-field' );

		var frame = wp.media( {
			title: i18n.frameTitle,
			button: { text: i18n.frameButton },
			library: { type: 'image' },
			multiple: false
		} );

		frame.on( 'select', function () {
			var attachment = frame.state().get( 'selection' ).first().toJSON();
			var url = attachment.sizes && attachment.sizes.thumbnail
				? attachment.sizes.thumbnail.url
				: attachment.url;
			setImage( $field, attachment.id, url );
		} );

		frame.open();
	} );

	$( document ).on( 'click', '.fb-category-image-remove', function ( e ) {
		e.preventDefault();
		setImage( $( this ).closest( '.fb-category-image-field' ), '', '' );
	} );

	// The "Add New Category" form submits via AJAX and doesn't reload,
	// so reset the picker after a successful add.
	$( document ).ajaxComplete( function ( event, xhr, settings ) {
		if ( settings.data && settings.data.indexOf( 'action=add-tag' ) !== -1 &&
			xhr.responseText && xhr.responseText.indexOf( '<wp_error>' ) === -1 ) {
			setImage( $( '#addtag .fb-category-image-field' ), '', '' );
		}
	} );
} )( jQuery );