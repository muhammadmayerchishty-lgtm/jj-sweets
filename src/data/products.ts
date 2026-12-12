export interface CakeSpec {
  kind: 'round' | 'slice' | 'cupcake' | 'eclair' | 'tart' | 'box'
  layers: 2 | 3 | 4
  spongeColor: string
  creamColor: string
  frostingColor: string
  drip?: string
  topping: 'cherries' | 'strawberries' | 'shavings' | 'gold-flakes' | 'rose-petals' | 'pistachio' | 'coffee-beans' | 'brownie' | 'none'
  candle?: boolean
}

export interface Product {
  slug: string
  name: string
  urdu?: string
  category: 'cake' | 'pastry' | 'box'
  tags: string[]
  description: string
  sizes: { label: string; price: number }[]
  spec: CakeSpec
  photo?: string
  model?: string
}

export const products: Product[] = [
  {"slug":"chocolate-truffle-cake","photo":"/image/products/chocolate-truffle-cake.webp","name":"Chocolate Truffle Cake","category":"cake","tags":["cake","chocolate"],"description":"Chocolate sponge layered with dark chocolate ganache.","sizes":[{"label":"1 lb","price":2800},{"label":"2 lb","price":5040}],"spec":{"kind":"round","layers":3,"spongeColor":"#49251e","creamColor":"#754034","frostingColor":"#49251e","topping":"shavings","drip":"#382017"}},
  {"slug":"fudge-brownie-cake","photo":"/image/products/fudge-brownie-cake.webp","name":"Fudge Brownie Cake","category":"cake","tags":["cake","fudge"],"description":"Chocolate sponge and fudge frosting topped with brownie pieces.","sizes":[{"label":"1 lb","price":2900},{"label":"2 lb","price":5220}],"spec":{"kind":"round","layers":3,"spongeColor":"#3b2314","creamColor":"#673626","frostingColor":"#432619","topping":"brownie","drip":"#382017"}},
  {"slug":"coffee-walnut-cake","photo":"/image/products/coffee-walnut-cake.webp","name":"Coffee Walnut Cake","category":"cake","tags":["cake","coffee"],"description":"Coffee sponge with coffee cream and chopped walnuts.","sizes":[{"label":"1 lb","price":2800},{"label":"2 lb","price":5040}],"spec":{"kind":"round","layers":3,"spongeColor":"#a67749","creamColor":"#e2b88d","frostingColor":"#bc8f62","topping":"coffee-beans"}},
  {"slug":"red-velvet-cake","photo":"/image/products/red-velvet-cake.webp","name":"Red Velvet Cake","category":"cake","tags":["cake","red"],"description":"Red cocoa sponge with cream cheese frosting.","sizes":[{"label":"1 lb","price":2700},{"label":"2 lb","price":4860}],"spec":{"kind":"round","layers":3,"spongeColor":"#992e40","creamColor":"#fff5e0","frostingColor":"#fff5e0","topping":"none"}},
  {"slug":"black-forest-cake","photo":"/image/products/black-forest-cake.webp","name":"Black Forest Cake","category":"cake","tags":["cake","black"],"description":"Chocolate sponge layered with whipped cream and cherries.","sizes":[{"label":"1 lb","price":2600},{"label":"2 lb","price":4680}],"spec":{"kind":"round","layers":3,"spongeColor":"#4d291f","creamColor":"#fff6e5","frostingColor":"#fff6e5","topping":"cherries"}},
  {"slug":"vanilla-strawberry-cake","photo":"/image/products/vanilla-strawberry-cake.webp","name":"Vanilla Strawberry Cake","category":"cake","tags":["cake","vanilla"],"description":"Vanilla sponge layered with cream and strawberries.","sizes":[{"label":"1 lb","price":2400},{"label":"2 lb","price":4320}],"spec":{"kind":"round","layers":3,"spongeColor":"#e1b678","creamColor":"#fff4dd","frostingColor":"#ffe9e5","topping":"strawberries"}},
  {"slug":"pistachio-rose-cake","photo":"/image/products/pistachio-rose-cake.webp","name":"Pistachio Rose Cake","category":"cake","tags":["cake","pistachio"],"description":"Pistachio sponge with rose cream and dried rose petals.","sizes":[{"label":"1 lb","price":3200},{"label":"2 lb","price":5760}],"spec":{"kind":"round","layers":3,"spongeColor":"#a6a06b","creamColor":"#f9dedc","frostingColor":"#f9dedc","topping":"rose-petals"}},
  {"slug":"caramel-crunch-cake","photo":"/image/products/caramel-crunch-cake.webp","name":"Caramel Crunch Cake","category":"cake","tags":["cake","caramel"],"description":"Vanilla sponge layered with caramel cream and caramel crunch.","sizes":[{"label":"1 lb","price":2700},{"label":"2 lb","price":4860}],"spec":{"kind":"round","layers":3,"spongeColor":"#d2a26b","creamColor":"#efcb9a","frostingColor":"#c3844d","topping":"none","drip":"#a95f2c"}},
  {"slug":"chocolate-eclair","photo":"/image/products/chocolate-eclair.webp","name":"Chocolate Eclair","category":"pastry","tags":["individual","chocolate"],"description":"Choux pastry filled with cream and glazed with chocolate.","sizes":[{"label":"Single","price":350}],"spec":{"kind":"eclair","layers":2,"spongeColor":"#c88c46","creamColor":"#fff1d5","frostingColor":"#513023","topping":"none"}},
  {"slug":"fruit-tart","photo":"/image/products/fruit-tart.webp","name":"Fruit Tart","category":"pastry","tags":["individual","fruit"],"description":"Shortcrust shell filled with custard and topped with fruit.","sizes":[{"label":"Single","price":480}],"spec":{"kind":"tart","layers":2,"spongeColor":"#c88c46","creamColor":"#f5d68d","frostingColor":"#f5d68d","topping":"strawberries"}},
  {"slug":"cheesecake-slice","photo":"/image/products/cheesecake-slice.webp","name":"Cheesecake Slice","category":"pastry","tags":["individual","cheesecake"],"description":"Cream cheese filling on a biscuit crust.","sizes":[{"label":"Single","price":650}],"spec":{"kind":"slice","layers":2,"spongeColor":"#ae7946","creamColor":"#fff1d5","frostingColor":"#fff6e5","topping":"none"}},
  {"slug":"chocolate-cupcake-box","photo":"/image/products/chocolate-cupcake-box.webp","name":"Chocolate Cupcake Box (6)","category":"box","tags":["gift","chocolate"],"description":"Six chocolate cupcakes with chocolate frosting.","sizes":[{"label":"Box of 6","price":1900}],"spec":{"kind":"cupcake","layers":2,"spongeColor":"#512d22","creamColor":"#865543","frostingColor":"#65402e","topping":"shavings"}},
  {"slug":"vanilla-cupcake-box","photo":"/image/products/vanilla-cupcake-box.webp","name":"Vanilla Cupcake Box (6)","category":"box","tags":["gift","vanilla"],"description":"Six vanilla cupcakes with vanilla frosting.","sizes":[{"label":"Box of 6","price":1800}],"spec":{"kind":"cupcake","layers":2,"spongeColor":"#deb078","creamColor":"#fff1d5","frostingColor":"#fff6e5","topping":"none"}},
  {"slug":"celebration-gift-box","photo":"/image/products/celebration-gift-box.webp","name":"Celebration Gift Box","category":"box","tags":["gift","celebration"],"description":"An assortment of cupcakes, brownies and pastries in a gift box.","sizes":[{"label":"Gift box","price":3500}],"spec":{"kind":"box","layers":2,"spongeColor":"#a56a46","creamColor":"#fff1d5","frostingColor":"#fff6e5","topping":"gold-flakes"}},
]

export const STORY_SLOTS = ["chocolate-truffle-cake","fudge-brownie-cake","coffee-walnut-cake","red-velvet-cake","black-forest-cake","vanilla-strawberry-cake","pistachio-rose-cake","caramel-crunch-cake","chocolate-eclair","fruit-tart","cheesecake-slice","chocolate-cupcake-box"]
