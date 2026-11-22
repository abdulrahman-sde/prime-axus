import Hero from "./components/hero";
import FeaturedProducts, {
  type FeaturedProduct,
} from "./components/featured-products";
import ShopByCategory, {
  type CategoryTile,
} from "./components/shop-by-category";
import TrustStrip from "./components/trust-strip";
import WhyShop from "./components/why-shop";
import HowItWorks from "./components/how-it-works";
import Faq from "./components/faq";
import CtaSection from "./components/cta-section";

export default function LandingPage({
  products,
  categories,
}: {
  products: FeaturedProduct[];
  categories: CategoryTile[];
}) {
  return (
    <div className="bg-background text-foreground">
      <main>
        <Hero categories={categories} />
        <TrustStrip />
        <FeaturedProducts products={products} />
        <ShopByCategory categories={categories} />
        <WhyShop />
        <HowItWorks />
        <Faq />
        <CtaSection />
      </main>
    </div>
  );
}
