# blubiq 1.0.0: sources of the compiled scripts

This repository holds the TypeScript and CSS sources of the JavaScript and CSS files in the `build/` folder of the blubiq plugin for WordPress (https://wordpress.org/plugins/blubiq/). It is generated automatically at every release and never edited by hand: each plugin version has a tag with the same number.

This is a generated copy: pull requests are not accepted here. For support, use the plugin's forum on WordPress.org: https://wordpress.org/support/plugin/blubiq/

## Build

1. Install Node.js 20 or later.
2. Check out the tag of your plugin version, for example `git checkout 1.0.0`.
3. Run `npm install`, then `npx wp-scripts build`.

The build uses @wordpress/scripts (webpack and Babel) with `webpack.config.js`.

## License

GPL-2.0-or-later, like the plugin.
