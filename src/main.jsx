import '@fontsource-variable/archivo/wdth.css';
import '../core/base.css';
import '../core/motion.css';
import './style.css';
import { launch } from '../core/shell.jsx';
import { Explore, StyleView } from './views/explore.jsx';
import { Recos } from './views/foryou.jsx';
import { Library } from './views/library.jsx';
import { TitleView, AuthorView } from './views/title.jsx';

launch([['explorer', 'Explorer', Explore], ['recos', 'Recos', Recos], ['biblio', 'Biblio', Library]], { title: TitleView, author: AuthorView, style: StyleView });
