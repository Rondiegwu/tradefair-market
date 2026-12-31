import Link from "next/link";

export default function Home() {
  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-zinc-50 to-white py-20 sm:py-32">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 mb-6">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500"></span>
              </span>
              Now serving Lagos wholesale markets
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-950 mb-6">
              Lagos&apos; B2B Wholesale
              <br />
              <span className="text-amber-600">Marketplace</span>
            </h1>
            <p className="text-lg sm:text-xl text-zinc-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Connect with verified wholesalers across Lagos markets. Source quality goods at
              competitive bulk prices — from Balogun to Alaba, Computer Village to Oshodi.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/catalog"
                className="w-full sm:w-auto rounded-lg bg-zinc-900 px-8 py-4 text-center font-semibold text-white hover:bg-zinc-700 transition-colors shadow-sm"
              >
                Browse Wholesale Catalog
              </Link>
              <Link
                href="/seller/listings/new"
                className="w-full sm:w-auto rounded-lg border-2 border-zinc-900 px-8 py-4 text-center font-semibold text-zinc-900 hover:bg-zinc-100 transition-colors"
              >
                Start Selling Wholesale
              </Link>
            </div>
          </div>

          {/* Trust Indicators */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div className="p-4">
              <div className="text-3xl font-bold text-amber-600 mb-1">500+</div>
              <div className="text-sm text-zinc-600">Verified Wholesalers</div>
            </div>
            <div className="p-4">
              <div className="text-3xl font-bold text-amber-600 mb-1">50+</div>
              <div className="text-sm text-zinc-600">Product Categories</div>
            </div>
            <div className="p-4">
              <div className="text-3xl font-bold text-amber-600 mb-1">₦2.5B+</div>
              <div className="text-sm text-zinc-600">Monthly GMV</div>
            </div>
            <div className="p-4">
              <div className="text-3xl font-bold text-amber-600 mb-1">24h</div>
              <div className="text-sm text-zinc-600">Avg. Response Time</div>
            </div>
          </div>
        </div>

        {/* Decorative background elements */}
        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <div className="absolute top-0 left-1/4 h-96 w-96 rounded-full bg-amber-100/50 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-zinc-100/50 blur-3xl" />
        </div>
      </section>

      {/* Value Propositions */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-zinc-950 mb-4">
              Built for Lagos Wholesale Trade
            </h2>
            <p className="text-lg text-zinc-600 max-w-2xl mx-auto">
              Tradefair Market understands the unique dynamics of Lagos wholesale — from
              market-day logistics to flexible payment terms.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <article className="p-6 rounded-2xl border border-zinc-100 hover:border-zinc-200 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-zinc-950 mb-2">Major Market Coverage</h3>
              <p className="text-zinc-600">
                Access suppliers from Balogun Textile, Alaba Electronics, Computer Village,
                Oshodi Market, Idumota, and emerging wholesale hubs across Lagos State.
              </p>
            </article>

            <article className="p-6 rounded-2xl border border-zinc-100 hover:border-zinc-200 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-zinc-950 mb-2">True Wholesale Pricing</h3>
              <p className="text-zinc-600">
                Tiered pricing with minimum order quantities. Negotiate directly with
                wholesalers for volume discounts — no retail markups, no middlemen.
              </p>
            </article>

            <article className="p-6 rounded-2xl border border-zinc-100 hover:border-zinc-200 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-zinc-950 mb-2">Verified &amp; Secure</h3>
              <p className="text-zinc-600">
                Every wholesaler undergoes KYC verification. Escrow-protected payments,
                dispute resolution, and trade assurance for peace of mind on every deal.
              </p>
            </article>
          </div>
        </div>
      </section>
      {/* More Value Props */}
      <section className="py-20 sm:py-28 bg-white border-t border-zinc-100">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <article className="p-6 rounded-2xl border border-zinc-100 hover:border-zinc-200 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h8a1 1 0 001-1z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 10V6a1 1 0 00-1-1h-6a1 1 0 00-1 1v4" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 18a1 1 0 001-1v-2a1 1 0 00-1-1H4a1 1 0 00-1 1v2a1 1 0 001 1h5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 18a1 1 0 001-1v-2a1 1 0 00-1-1h-5a1 1 0 00-1 1v2a1 1 0 001 1h5z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-zinc-950 mb-2">Lagos Logistics Integration</h3>
              <p className="text-zinc-600">
                Door-to-door delivery across Lagos mainland and island. Partner dispatch
                riders, waybill tracking, and market-day pickup coordination built in.
              </p>
            </article>

            <article className="p-6 rounded-2xl border border-zinc-100 hover:border-zinc-200 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-zinc-950 mb-2">Flexible Payment Terms</h3>
              <p className="text-zinc-600">
                Pay on delivery, bank transfer, USSD, or installment plans. Trade credit
                for established buyers. We speak the language of Lagos business.
              </p>
            </article>

            <article className="p-6 rounded-2xl border border-zinc-100 hover:border-zinc-200 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-zinc-950 mb-2">50+ Wholesale Categories</h3>
              <p className="text-zinc-600">
                Textiles, electronics, building materials, foodstuffs, automotive parts,
                beauty supplies, and more — organized for how Lagos traders actually buy.
              </p>
            </article>
          </div>
        </div>
      </section>
      {/* How It Works */}
      <section className="py-20 sm:py-28 bg-zinc-50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-zinc-950 mb-4">
              How Tradefair Market Works
            </h2>
            <p className="text-lg text-zinc-600 max-w-2xl mx-auto">
              Simple steps to start trading wholesale on your terms.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="relative p-8 rounded-2xl bg-white border border-zinc-100">
              <div className="absolute -top-3 left-8 w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center text-white font-bold text-xl">
                1
              </div>
              <div className="pt-8">
                <h3 className="text-xl font-semibold text-zinc-950 mb-3">Discover &amp; Compare</h3>
                <p className="text-zinc-600 mb-6">
                  Browse verified wholesalers by category, location, or product. Compare
                  prices, MOQs, and delivery options side by side.
                </p>
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 hover:text-amber-700"
                >
                  Explore catalog
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
              </div>
            </div>

            <div className="relative p-8 rounded-2xl bg-white border border-zinc-100">
              <div className="absolute -top-3 left-8 w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center text-white font-bold text-xl">
                2
              </div>
              <div className="pt-8">
                <h3 className="text-xl font-semibold text-zinc-950 mb-3">Connect &amp; Negotiate</h3>
                <p className="text-zinc-600 mb-6">
                  Message wholesalers directly. Request samples, negotiate bulk pricing,
                  and agree on delivery terms — all on the platform.
                </p>
                <Link
                  href="/categories"
                  className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 hover:text-amber-700"
                >
                  Browse categories
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
              </div>
            </div>

            <div className="relative p-8 rounded-2xl bg-zinc-900 border border-zinc-800">
              <div className="absolute -top-3 left-8 w-12 h-12 rounded-full bg-amber-500 flex items-center justify-center text-zinc-900 font-bold text-xl">
                3
              </div>
              <div className="pt-8">
                <h3 className="text-xl font-semibold text-white mb-3">Start Selling Wholesale</h3>
                <p className="text-zinc-300 mb-6">
                  List your inventory, set tiered pricing, manage orders, and grow your
                  B2B customer base across Lagos markets.
                </p>
                <Link
                  href="/seller/listings/new"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-zinc-900 font-medium hover:bg-amber-400 transition-colors"
                >
                  Create your first listing
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Market Categories Preview */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-zinc-950 mb-2">
                Top Wholesale Categories
              </h2>
              <p className="text-zinc-600">High-demand categories driving Lagos wholesale trade</p>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 hover:text-amber-700 hidden sm:flex"
            >
              View all categories
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { name: "Textiles &amp; Fabrics", count: "120+", icon: "🧵", market: "Balogun" },
              { name: "Electronics &amp; Phones", count: "85+", icon: "📱", market: "Computer Village" },
              { name: "Building Materials", count: "95+", icon: "🧱", market: "Oshodi" },
              { name: "Foodstuffs &amp; Provisions", count: "110+", icon: "🍚", market: "Mile 12" },
              { name: "Automotive Parts", count: "70+", icon: "🔧", market: "Ladipo" },
              { name: "Beauty &amp; Cosmetics", count: "65+", icon: "💄", market: "Trade Fair" },
              { name: "Fashion &amp; Footwear", count: "90+", icon: "👟", market: "Yaba" },
              { name: "Home &amp; Kitchenware", count: "55+", icon: "🍳", market: "Alaba" },
            ].map((cat) => (
              <Link
                key={cat.name}
                href="/categories"
                className="p-5 rounded-xl border border-zinc-100 hover:border-zinc-300 hover:shadow-md transition-all group"
              >
                <div className="text-3xl mb-2">{cat.icon}</div>
                <h3 className="font-semibold text-zinc-950 group-hover:text-amber-600 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-sm text-zinc-500 mt-1">{cat.count} suppliers</p>
                <p className="text-xs text-amber-600 mt-1 font-medium">{cat.market} Market</p>
              </Link>
            ))}
          </div>

          <div className="text-center sm:hidden">
            <Link
              href="/categories"
              className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 hover:text-amber-700"
            >
              View all categories
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 sm:py-28 bg-zinc-950">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
            Ready to Trade Wholesale in Lagos?
          </h2>
          <p className="text-lg text-zinc-300 mb-10 max-w-2xl mx-auto">
            Join thousands of Lagos traders already using Tradefair Market. Whether
            you&apos;re buying in bulk or selling to retailers, your next deal starts here.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/sign-in"
              className="w-full sm:w-auto rounded-lg bg-amber-500 px-8 py-4 text-center font-semibold text-zinc-950 hover:bg-amber-400 transition-colors"
            >
              Get Started Free
            </Link>
            <Link
              href="/catalog"
              className="w-full sm:w-auto rounded-lg border-2 border-zinc-700 px-8 py-4 text-center font-semibold text-white hover:border-zinc-500 hover:bg-zinc-800 transition-colors"
            >
              Browse Catalog First
            </Link>
          </div>
        </div>
      </section>
      {/* Footer CTA for Sellers */}
      <section className="py-16 bg-zinc-50 border-t border-zinc-100">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 items-center">
            <div className="text-center md:text-left">
              <h3 className="text-2xl font-bold text-zinc-950 mb-2">Are you a Lagos wholesaler?</h3>
              <p className="text-zinc-600">
                List your products, reach retailers across Nigeria, and grow your B2B
                revenue on Lagos&apos; fastest-growing wholesale platform.
              </p>
            </div>
            <div className="hidden md:block border-l border-zinc-200 pl-8">
              <ul className="space-y-3 text-zinc-600">
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-amber-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Free seller registration with KYC verification
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-amber-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Tiered wholesale pricing &amp; MOQ management
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-amber-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Order management &amp; logistics coordination
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-amber-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Analytics &amp; buyer insights dashboard
                </li>
              </ul>
            </div>
            <div className="text-center md:text-right">
              <Link
                href="/seller/listings/new"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-lg bg-zinc-900 text-white font-semibold hover:bg-zinc-700 transition-colors"
              >
                Start Selling Now
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
              <p className="mt-4 text-sm text-zinc-500">No commitment • Cancel anytime • 0% setup fee</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
