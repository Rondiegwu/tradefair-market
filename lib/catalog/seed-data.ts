import type { SpecificationDefinition } from "@/lib/types";

export type CategorySeed = {
  id: string;
  name: string;
  parentId: string | null;
  specificationDefinitions: SpecificationDefinition[];
};

const required = (key: string, label: string): SpecificationDefinition => ({
  key,
  label,
  required: true,
});

const optional = (key: string, label: string): SpecificationDefinition => ({
  key,
  label,
  required: false,
});

export const PHASE_ONE_CATEGORIES: CategorySeed[] = [
  {
    id: "cat-cosmetics",
    name: "Cosmetics",
    parentId: null,
    specificationDefinitions: [],
  },
  {
    id: "cat-skincare",
    name: "Skincare",
    parentId: "cat-cosmetics",
    specificationDefinitions: [
      required("skinType", "Skin type"),
      optional("volume", "Volume"),
    ],
  },
  {
    id: "cat-makeup",
    name: "Makeup",
    parentId: "cat-cosmetics",
    specificationDefinitions: [required("shade", "Shade")],
  },
  {
    id: "cat-fragrance",
    name: "Fragrance",
    parentId: "cat-cosmetics",
    specificationDefinitions: [required("scentFamily", "Scent family")],
  },
  {
    id: "cat-hair-care",
    name: "Hair Care",
    parentId: "cat-cosmetics",
    specificationDefinitions: [],
  },
];

export const PHASE_TWO_CATEGORIES: CategorySeed[] = [
  {
    id: "cat-fabrics",
    name: "Fabrics",
    parentId: null,
    specificationDefinitions: [],
  },
  {
    id: "cat-ankara",
    name: "Ankara",
    parentId: "cat-fabrics",
    specificationDefinitions: [required("material", "Material")],
  },
  {
    id: "cat-lace",
    name: "Lace",
    parentId: "cat-fabrics",
    specificationDefinitions: [required("material", "Material")],
  },
  {
    id: "cat-fashion",
    name: "Fashion",
    parentId: null,
    specificationDefinitions: [],
  },
  {
    id: "cat-womens",
    name: "Women's wear",
    parentId: "cat-fashion",
    specificationDefinitions: [required("size", "Size")],
  },
  {
    id: "cat-mens",
    name: "Men's wear",
    parentId: "cat-fashion",
    specificationDefinitions: [required("size", "Size")],
  },
  {
    id: "cat-electronics",
    name: "Electronics",
    parentId: null,
    specificationDefinitions: [],
  },
  {
    id: "cat-phones",
    name: "Phones",
    parentId: "cat-electronics",
    specificationDefinitions: [required("brand", "Brand")],
  },
  {
    id: "cat-accessories",
    name: "Accessories",
    parentId: "cat-electronics",
    specificationDefinitions: [required("brand", "Brand")],
  },
];
