




import { initPickers } from '../../../runtime/src/picker';
import '../../../runtime/src/styles/picker.css';
import '../ui/picker.css';
import { pickerText } from '../ui/pickerText';

export function initAdminPickers( root: ParentNode = document ): void {
	if ( ! root.querySelector( 'input[data-zz-picker]' ) ) {
		return;
	}
	window.blubiqPicker = { ...pickerText(), ...window.blubiqPicker };
	initPickers( root );
}
