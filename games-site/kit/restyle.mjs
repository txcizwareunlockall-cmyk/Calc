// Prints the theme for one of the older games as JSON, for the script that patches them
import { css, theme } from './theme.mjs'; console.log(JSON.stringify({ css: css(process.argv[2]), t: theme(process.argv[2]) }));
