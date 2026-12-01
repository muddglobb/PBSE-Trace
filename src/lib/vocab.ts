/**
 * Canonical Linked Data Vocabularies for TRACE
 *
 * All domain entities and properties strictly use verified https://schema.org/
 * classes and predicates (zero custom ontology required).
 *
 * Standard Solid / RDF namespaces (RDF, FOAF, VCARD, SOLID) are used strictly
 * for RDF typing, WebID profile discovery, and Solid Type Index interoperability.
 */

export const SCHEMA_NS = 'https://schema.org/' as const
export const SCHEMA_VERSION = 'https://schema.org/version/latest/' as const

export const RDF = {
  type: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type',
} as const

export const FOAF = {
  name: 'http://xmlns.com/foaf/0.1/name',
  img: 'http://xmlns.com/foaf/0.1/img',
} as const

export const VCARD = {
  fn: 'http://www.w3.org/2006/vcard/ns#fn',
  hasPhoto: 'http://www.w3.org/2006/vcard/ns#hasPhoto',
} as const

export const SOLID = {
  privateTypeIndex: 'http://www.w3.org/ns/solid/terms#privateTypeIndex',
  publicTypeIndex: 'http://www.w3.org/ns/solid/terms#publicTypeIndex',
  TypeRegistration: 'http://www.w3.org/ns/solid/terms#TypeRegistration',
  forClass: 'http://www.w3.org/ns/solid/terms#forClass',
  instanceContainer: 'http://www.w3.org/ns/solid/terms#instanceContainer',
} as const

/**
 * Verified https://schema.org/ Types and Properties
 */
export const SCHEMA = {
  // Types (Classes)
  Project: `${SCHEMA_NS}Project`,
  Organization: `${SCHEMA_NS}Organization`,
  OrganizationRole: `${SCHEMA_NS}OrganizationRole`,
  CreativeWork: `${SCHEMA_NS}CreativeWork`,
  DigitalDocument: `${SCHEMA_NS}DigitalDocument`,
  MediaObject: `${SCHEMA_NS}MediaObject`,
  Review: `${SCHEMA_NS}Review`,
  Rating: `${SCHEMA_NS}Rating`,
  Collection: `${SCHEMA_NS}Collection`,
  Audience: `${SCHEMA_NS}Audience`,
  Person: `${SCHEMA_NS}Person`,
  Action: `${SCHEMA_NS}Action`,

  // ActionStatusType enum IRIs
  PotentialActionStatus: `${SCHEMA_NS}PotentialActionStatus`,
  ActiveActionStatus: `${SCHEMA_NS}ActiveActionStatus`,
  CompletedActionStatus: `${SCHEMA_NS}CompletedActionStatus`,

  // Thing properties (inherited by all Schema.org types)
  identifier: `${SCHEMA_NS}identifier`,
  name: `${SCHEMA_NS}name`,
  alternateName: `${SCHEMA_NS}alternateName`,
  description: `${SCHEMA_NS}description`,
  url: `${SCHEMA_NS}url`,
  sameAs: `${SCHEMA_NS}sameAs`,
  additionalType: `${SCHEMA_NS}additionalType`,

  // Organization & Project properties
  foundingDate: `${SCHEMA_NS}foundingDate`,
  dissolutionDate: `${SCHEMA_NS}dissolutionDate`,
  founder: `${SCHEMA_NS}founder`,
  member: `${SCHEMA_NS}member`,
  parentOrganization: `${SCHEMA_NS}parentOrganization`,
  keywords: `${SCHEMA_NS}keywords`,

  // Role & OrganizationRole properties
  roleName: `${SCHEMA_NS}roleName`,
  startDate: `${SCHEMA_NS}startDate`,
  endDate: `${SCHEMA_NS}endDate`,

  // CreativeWork & DigitalDocument & Collection properties
  mainEntity: `${SCHEMA_NS}mainEntity`,
  author: `${SCHEMA_NS}author`,
  about: `${SCHEMA_NS}about`,
  abstract: `${SCHEMA_NS}abstract`,
  temporalCoverage: `${SCHEMA_NS}temporalCoverage`,
  hasPart: `${SCHEMA_NS}hasPart`,
  isPartOf: `${SCHEMA_NS}isPartOf`,
  isBasedOn: `${SCHEMA_NS}isBasedOn`,
  review: `${SCHEMA_NS}review`,
  creativeWorkStatus: `${SCHEMA_NS}creativeWorkStatus`,
  dateCreated: `${SCHEMA_NS}dateCreated`,
  dateModified: `${SCHEMA_NS}dateModified`,
  schemaVersion: `${SCHEMA_NS}schemaVersion`,
  audience: `${SCHEMA_NS}audience`,
  encodingFormat: `${SCHEMA_NS}encodingFormat`,

  // MediaObject properties
  contentUrl: `${SCHEMA_NS}contentUrl`,
  contentSize: `${SCHEMA_NS}contentSize`,
  sha256: `${SCHEMA_NS}sha256`,
  uploadDate: `${SCHEMA_NS}uploadDate`,

  // Action properties (Task Delegation)
  actionStatus: `${SCHEMA_NS}actionStatus`,
  agent: `${SCHEMA_NS}agent`,
  participant: `${SCHEMA_NS}participant`,
  object: `${SCHEMA_NS}object`,
  result: `${SCHEMA_NS}result`,
  startTime: `${SCHEMA_NS}startTime`,
  endTime: `${SCHEMA_NS}endTime`,

  // Audience properties
  audienceType: `${SCHEMA_NS}audienceType`,

  // Review & Rating properties
  itemReviewed: `${SCHEMA_NS}itemReviewed`,
  reviewAspect: `${SCHEMA_NS}reviewAspect`,
  reviewBody: `${SCHEMA_NS}reviewBody`,
  reviewRating: `${SCHEMA_NS}reviewRating`,
  ratingValue: `${SCHEMA_NS}ratingValue`,
  ratingExplanation: `${SCHEMA_NS}ratingExplanation`,
} as const

export type SchemaIri = (typeof SCHEMA)[keyof typeof SCHEMA]
