import SiteHeader from './components/site-header';
import Hero from './components/hero';
import Approach from './components/approach';
import Services from './components/services';
import Catalog from './components/catalog';
import Construction from './components/construction';
import Showcase from './components/showcase';
import Reviews from './components/reviews';
import SiteFooter from './components/site-footer';
import Application from './components/application';
import ShowcaseDialog from './components/showcase-dialog';
import CatalogDialog from './components/catalog-dialog';
import SiteRuntime from './site-runtime';

export default function Home() {
  return (
    <>
      <a className="skip-site" href="#main">К содержанию</a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <Approach />
        <Services />
        <Catalog />
        <Construction />
        <Showcase />
        <Reviews />
      </main>
      <SiteFooter />
      <Application />
      <ShowcaseDialog />
      <CatalogDialog />
      <SiteRuntime />
    </>
  );
}
