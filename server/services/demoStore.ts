import crypto from 'crypto';
import type {
  AppNotification,
  InternalReport,
  PotentialMatch,
  PublicReport,
  RecoveryRecord,
  VerificationSession,
} from '../../shared/types/findora';
import { toPublicReport } from '../utils/validation';

function buildSeedReports(): InternalReport[] {
  const now = '2026-12-09T14:00:00.000Z';
  return [
    {
      id: 'rep_lost_camera',
      referenceCode: 'FND-2041',
      type: 'lost',
      itemName: 'Silver Rangefinder Film Camera',
      category: 'Cameras & Optics',
      publicDescription:
        'Classic silver and black 35mm rangefinder camera with a woven forest green canvas neck strap. Last seen near Terminal 2 espresso bar after morning boarding call.',
      visibleCharacteristics: ['Silver top plate', 'Black leatherette body', 'Forest green woven strap', '50mm f/2 lens'],
      imageUrl: '/src/assets/images/item_vintage_camera_1796891803852.jpg',
      date: '2026-12-07',
      location: 'San Francisco International Airport, Terminal 2',
      reporterDisplayName: 'Clara V.',
      privateContact: 'clara.vance.demo@example.invalid',
      hiddenIdentifyingDetails: 'Engraved initials "C.M.V." inside bottom baseplate; loaded with Kodak Portra 400 at frame 24.',
      status: 'matched',
      ownerUid: 'demo_user_clara',
      isSample: true,
      visualAnalysis: {
        itemType: '35mm rangefinder film camera',
        primaryColors: ['Silver', 'Black', 'Forest green'],
        materials: ['Brushed metal', 'Textured leatherette', 'Woven canvas'],
        visibleBrandMarkings: 'Leica M3',
        visualCharacteristics: ['Rangefinder viewfinder windows', '50mm silver lens barrel', 'Green woven strap'],
        conditionNotes: 'Clean body with light handling wear on strap lugs.',
        analyzedBy: 'demo-baseline',
        analyzedAt: now,
      },
      createdAt: '2026-12-07T16:30:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_found_camera',
      referenceCode: 'FND-2048',
      type: 'found',
      itemName: 'Vintage Silver Film Camera with Green Strap',
      category: 'Cameras & Optics',
      publicDescription:
        'Found resting on a travertine café bench near Gate D4 at SFO Terminal 2. Turned in to airport lounge concierge desk with strap attached.',
      visibleCharacteristics: ['Silver metal top', 'Black textured grip', 'Dark green strap', '50mm lens'],
      imageUrl: '/src/assets/images/item_vintage_camera_1796891803852.jpg',
      date: '2026-12-07',
      location: 'SFO Terminal 2, Gate D4 Lounge',
      reporterDisplayName: 'Marcus H.',
      privateContact: 'marcus.hall.demo@example.invalid',
      hiddenIdentifyingDetails: 'Baseplate has small engraved initials C.M.V. and frame counter reads 24.',
      status: 'matched',
      ownerUid: 'demo_user_marcus',
      isSample: true,
      visualAnalysis: {
        itemType: '35mm rangefinder film camera',
        primaryColors: ['Silver', 'Black', 'Forest green'],
        materials: ['Brushed aluminum', 'Leatherette', 'Woven fabric'],
        visibleBrandMarkings: 'Leica M3',
        visualCharacteristics: ['Silver 50mm lens', 'Woven forest green strap', 'Top dial assembly'],
        conditionNotes: 'Intact optical glass, no visible drops.',
        analyzedBy: 'demo-baseline',
        analyzedAt: now,
      },
      createdAt: '2026-12-07T18:10:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_lost_backpack',
      referenceCode: 'FND-2053',
      type: 'lost',
      itemName: 'Cognac Full-Grain Leather Backpack',
      category: 'Bags & Luggage',
      publicDescription:
        'Structured cognac brown leather commuter backpack with dual front brass buckles and top grab handle. Left on the 18:15 Union Station express platform.',
      visibleCharacteristics: ['Cognac leather', 'Dual brass buckles', 'Front flap pocket', 'Top leather handle'],
      imageUrl: '/src/assets/images/item_leather_backpack_1796891804634.jpg',
      date: '2026-12-06',
      location: 'Union Station, Chicago, Track 14',
      reporterDisplayName: 'Julian R.',
      privateContact: 'julian.ross.demo@example.invalid',
      hiddenIdentifyingDetails: 'Inside zippered pocket contains a navy linen architectural sketchbook and silver fountain pen.',
      status: 'verifying',
      ownerUid: 'demo_user_julian',
      isSample: true,
      visualAnalysis: {
        itemType: 'Leather commuter backpack',
        primaryColors: ['Cognac brown', 'Antique brass'],
        materials: ['Full-grain leather', 'Brass hardware'],
        visibleBrandMarkings: null,
        visualCharacteristics: ['Twin vertical buckle straps', 'Lower snap pocket', 'Structured side gusset'],
        conditionNotes: 'Natural leather patina with minor corner rub.',
        analyzedBy: 'demo-baseline',
        analyzedAt: now,
      },
      createdAt: '2026-12-06T20:05:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_found_backpack',
      referenceCode: 'FND-2059',
      type: 'found',
      itemName: 'Tan Leather Buckle Commuter Rucksack',
      category: 'Bags & Luggage',
      publicDescription:
        'Picked up from waiting bench outside Union Station Great Hall café. Kept safely with station lost property desk.',
      visibleCharacteristics: ['Cognac leather', 'Two brass buckles', 'Front pouch pocket', 'Leather shoulder straps'],
      imageUrl: '/src/assets/images/item_leather_backpack_1796891804634.jpg',
      date: '2026-12-06',
      location: 'Chicago Union Station, Great Hall',
      reporterDisplayName: 'Elena K.',
      privateContact: 'elena.k.demo@example.invalid',
      hiddenIdentifyingDetails: 'Contains a dark blue cloth-bound sketchbook with pencil architectural elevations.',
      status: 'verifying',
      ownerUid: 'demo_user_elena',
      isSample: true,
      visualAnalysis: {
        itemType: 'Leather rucksack',
        primaryColors: ['Cognac', 'Tan', 'Brass'],
        materials: ['Full-grain leather', 'Brass'],
        visibleBrandMarkings: null,
        visualCharacteristics: ['Dual flap buckles', 'Top handle', 'Lower cargo pocket'],
        conditionNotes: 'Excellent structural shape.',
        analyzedBy: 'demo-baseline',
        analyzedAt: now,
      },
      createdAt: '2026-12-06T21:40:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_lost_headphones',
      referenceCode: 'FND-2062',
      type: 'lost',
      itemName: 'Matte Charcoal Wireless Headphones & Felt Case',
      category: 'Electronics',
      publicDescription:
        'Matte charcoal over-ear noise-canceling headphones paired with a heather-gray zip felt hard case. Misplaced in Kyoto Shinkansen Car 7.',
      visibleCharacteristics: ['Matte charcoal finish', 'Heather gray felt case', 'Black leather zipper pull'],
      imageUrl: '/src/assets/images/item_wireless_headphones_1796891804165.jpg',
      date: '2026-12-08',
      location: 'Kyoto Station, Tokaido Shinkansen Platform 12',
      reporterDisplayName: 'Kenji T.',
      privateContact: 'kenji.t.demo@example.invalid',
      hiddenIdentifyingDetails: 'Inside the mesh pouch is a short braided USB-C cable with a yellow tape wrap.',
      status: 'open',
      ownerUid: 'demo_user_kenji',
      isSample: true,
      visualAnalysis: {
        itemType: 'Over-ear wireless headphones',
        primaryColors: ['Charcoal', 'Heather gray'],
        materials: ['Matte polymer', 'Synthetic leather', 'Molded wool felt'],
        visibleBrandMarkings: null,
        visualCharacteristics: ['Minimalist earcups', 'USB-C charging port', 'Zippered gray felt case'],
        conditionNotes: 'Like-new surface condition.',
        analyzedBy: 'demo-baseline',
        analyzedAt: now,
      },
      createdAt: '2026-12-08T09:15:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_found_watch',
      referenceCode: 'FND-2068',
      type: 'found',
      itemName: 'Brushed Steel Mechanical Watch with Navy Dial',
      category: 'Watches & Jewelry',
      publicDescription:
        'Found near the sink counter in Zurich HB First Class Lounge. Brushed stainless steel case, deep navy textured dial, cognac leather strap.',
      visibleCharacteristics: ['Brushed steel case', 'Deep navy dial', 'Date window at 3', 'Cognac leather strap'],
      imageUrl: '/src/assets/images/item_signet_watch_1796891805050.jpg',
      date: '2026-12-08',
      location: 'Zurich Main Station (Zurich HB), Lounge',
      reporterDisplayName: 'Lukas M.',
      privateContact: 'lukas.m.demo@example.invalid',
      hiddenIdentifyingDetails: 'Caseback is engraved "2024 Summit · Geneva" and serial ends in 419.',
      status: 'open',
      ownerUid: 'demo_user_lukas',
      isSample: true,
      visualAnalysis: {
        itemType: 'Mechanical wristwatch',
        primaryColors: ['Steel silver', 'Navy blue', 'Cognac brown'],
        materials: ['Brushed stainless steel', 'Leather strap'],
        visibleBrandMarkings: null,
        visualCharacteristics: ['Cream contrast stitching on lugs', 'Date window', 'Baton hour markers'],
        conditionNotes: 'Running smoothly, minimal bezel hairline marks.',
        analyzedBy: 'demo-baseline',
        analyzedAt: now,
      },
      createdAt: '2026-12-08T13:20:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_lost_wallet',
      referenceCode: 'FND-2074',
      type: 'lost',
      itemName: 'Forest Green Pebble Leather Travel Wallet',
      category: 'Wallets & Documents',
      publicDescription:
        'Deep forest green zip-around passport organizer with antique brass zipper and detached cream leather luggage tag.',
      visibleCharacteristics: ['Forest green pebble grain', 'Brass zip closure', 'Cream luggage tag'],
      imageUrl: '/src/assets/images/item_passport_wallet_1796891804862.jpg',
      date: '2026-12-05',
      location: 'London Heathrow Terminal 5, Departures Security',
      reporterDisplayName: 'Amara S.',
      privateContact: 'amara.s.demo@example.invalid',
      hiddenIdentifyingDetails: 'Contains boarding pass stub for BA287 and a pressed cedar bookmark inside slot 2.',
      status: 'open',
      ownerUid: 'demo_user_amara',
      isSample: true,
      visualAnalysis: {
        itemType: 'Zip travel passport wallet',
        primaryColors: ['Forest green', 'Cream', 'Brass'],
        materials: ['Pebbled leather', 'Brass zipper'],
        visibleBrandMarkings: null,
        visualCharacteristics: ['Corner brass rivets', 'Matching green strap on cream tag'],
        conditionNotes: 'Clean pebbled finish.',
        analyzedBy: 'demo-baseline',
        analyzedAt: now,
      },
      createdAt: '2026-12-05T11:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_found_keys',
      referenceCode: 'FND-2079',
      type: 'found',
      itemName: 'Brass Carabiner Key Set with Leather Fob',
      category: 'Keys & Access',
      publicDescription:
        'Heavy solid brass carabiner holding two house keys and an NFC office fob on a dark brown stitched leather tab. Found on Mercer St crosswalk.',
      visibleCharacteristics: ['Solid brass carabiner', 'Two brass keys', 'Stitched brown leather fob'],
      imageUrl: '',
      svgIllustrationKey: 'keys',
      date: '2026-12-09',
      location: 'SoHo, Mercer Street & Prince Street, New York',
      reporterDisplayName: 'Nadia P.',
      privateContact: 'nadia.p.demo@example.invalid',
      hiddenIdentifyingDetails: 'Leather fob reverse side has blind-debossed studio unit number "4B".',
      status: 'open',
      ownerUid: 'demo_user_nadia',
      isSample: true,
      createdAt: '2026-12-04T08:45:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_lost_eyewear',
      referenceCode: 'FND-2083',
      type: 'lost',
      itemName: 'Warm Tortoiseshell Acetate Prescription Glasses',
      category: 'Eyewear',
      publicDescription:
        'Round keyhole-bridge tortoiseshell eyeglasses left on an outdoor reading table in Bryant Park.',
      visibleCharacteristics: ['Amber tortoiseshell acetate', 'Keyhole bridge', 'Silver hinge pins'],
      imageUrl: '',
      svgIllustrationKey: 'eyewear',
      date: '2026-12-08',
      location: 'Bryant Park Reading Room, Midtown Manhattan',
      reporterDisplayName: 'David L.',
      privateContact: 'david.l.demo@example.invalid',
      hiddenIdentifyingDetails: 'Left temple inner arm is stamped "49-21-145" and prescription has mild astigmatism.',
      status: 'open',
      ownerUid: 'demo_user_david',
      isSample: true,
      createdAt: '2026-12-04T17:10:00.000Z',
      updatedAt: now,
    },
    {
      id: 'rep_found_earbuds',
      referenceCode: 'FND-2090',
      type: 'found',
      itemName: 'Matte Ivory Wireless Earbuds Charging Case',
      category: 'Electronics',
      publicDescription:
        'Compact matte ivory wireless earbud case found under seat 14A on evening flight from Austin to Denver.',
      visibleCharacteristics: ['Matte ivory case', 'LED status pinhole', 'USB-C bottom port'],
      imageUrl: '',
      svgIllustrationKey: 'earbuds',
      date: '2026-12-09',
      location: 'Denver International Airport, Concourse B',
      reporterDisplayName: 'Sofia G.',
      privateContact: 'sofia.g.demo@example.invalid',
      hiddenIdentifyingDetails: 'Bluetooth device name broadcasts as "Toby Studio Buds" and left tip is medium foam.',
      status: 'open',
      ownerUid: 'demo_user_sofia',
      isSample: true,
      createdAt: '2026-12-04T11:30:00.000Z',
      updatedAt: now,
    },
  ];
}

function buildSeedMatches(reports: InternalReport[]): PotentialMatch[] {
  const lostCam = toPublicReport(reports.find((r) => r.id === 'rep_lost_camera')!);
  const foundCam = toPublicReport(reports.find((r) => r.id === 'rep_found_camera')!);
  const lostBag = toPublicReport(reports.find((r) => r.id === 'rep_lost_backpack')!);
  const foundBag = toPublicReport(reports.find((r) => r.id === 'rep_found_backpack')!);

  return [
    {
      id: 'match_demo_camera',
      lostReportId: lostCam.id,
      foundReportId: foundCam.id,
      lostReport: lostCam,
      foundReport: foundCam,
      participantUids: [lostCam.ownerUid, foundCam.ownerUid],
      overallScore: 91,
      breakdown: {
        visualScore: 94,
        descriptionScore: 88,
        locationScore: 90,
        dateScore: 100,
        weights: { visual: 0.4, description: 0.3, location: 0.2, date: 0.1 },
      },
      confidenceLevel: 'high',
      matchingCharacteristics: [
        'Same category (Cameras & Optics)',
        'Silver rangefinder body with black leatherette',
        'Woven forest green canvas strap & 50mm lens',
        'Geographic overlap: SFO Terminal 2',
        'Same-day timeline alignment (2026-12-07)',
      ],
      differences: [
        'Lost report mentions espresso bar; found report specifies Gate D4 Lounge bench',
      ],
      explanation:
        'Demo Baseline Match (91% correspondence): Strong alignment in camera body finish, forest green strap, 50mm lens, Terminal 2 location, and same-day reporting. Private baseplate engraving verification is pending.',
      analysisSource: 'demo-baseline',
      ownershipDisclaimer:
        'This correspondence score is an investigative signal based on public traits only and does not verify ownership.',
      status: 'detected',
      isSample: true,
      createdAt: '2026-12-07T18:30:00.000Z',
      updatedAt: '2026-12-07T18:30:00.000Z',
    },
    {
      id: 'match_demo_backpack',
      lostReportId: lostBag.id,
      foundReportId: foundBag.id,
      lostReport: lostBag,
      foundReport: foundBag,
      participantUids: [lostBag.ownerUid, foundBag.ownerUid],
      overallScore: 86,
      breakdown: {
        visualScore: 90,
        descriptionScore: 81,
        locationScore: 84,
        dateScore: 100,
        weights: { visual: 0.4, description: 0.3, location: 0.2, date: 0.1 },
      },
      confidenceLevel: 'high',
      matchingCharacteristics: [
        'Same category (Bags & Luggage)',
        'Cognac full-grain leather with twin brass buckles',
        'Front flap cargo pocket & top handle',
        'Geographic overlap: Chicago Union Station',
        'Same-day evening timeline (2026-12-06)',
      ],
      differences: [
        'Lost on Track 14 platform; recovered near Great Hall café',
      ],
      explanation:
        'Demo Baseline Match (86% correspondence): Visual construction, dual brass buckles, Union Station location, and same-evening timestamps closely align. Claimant has submitted private interior-contents verification for review.',
      analysisSource: 'demo-baseline',
      ownershipDisclaimer:
        'This correspondence score is an investigative signal based on public traits only and does not verify ownership.',
      status: 'verification_pending',
      isSample: true,
      createdAt: '2026-12-06T22:00:00.000Z',
      updatedAt: '2026-12-07T09:15:00.000Z',
    },
  ];
}

function buildSeedVerifications(): VerificationSession[] {
  return [
    {
      id: 'ver_demo_backpack',
      matchId: 'match_demo_backpack',
      lostReportId: 'rep_lost_backpack',
      foundReportId: 'rep_found_backpack',
      claimantUid: 'demo_user_julian',
      finderUid: 'demo_user_elena',
      questions: [
        {
          id: 'vq_1',
          prompt: 'Describe any distinctive personal items stored inside the interior zippered pocket.',
          focusArea: 'Interior Contents',
        },
        {
          id: 'vq_2',
          prompt: 'What writing instrument or notebook material is inside the bag, if any?',
          focusArea: 'Withheld Belongings',
        },
      ],
      claimantAnswers: [
        'A navy linen-bound architectural sketchbook and a silver fountain pen inside the zip pocket.',
        'Navy cloth sketchbook containing elevation pencil drawings.',
      ],
      score: 92,
      aiEvaluationSummary:
        'Demo Baseline Evaluation: Claimant answers accurately match withheld details (navy cloth sketchbook with architectural drawings) without disclosing secrets. Ready for human handoff approval.',
      evaluationSource: 'demo-baseline',
      status: 'under_review',
      requiresHumanConfirmation: true,
      isSample: true,
      createdAt: '2026-12-07T08:30:00.000Z',
      updatedAt: '2026-12-07T09:15:00.000Z',
    },
  ];
}

function buildSeedRecoveries(): RecoveryRecord[] {
  return [
    {
      id: 'rec_demo_camera',
      matchId: 'match_demo_camera',
      lostReportId: 'rep_lost_camera',
      foundReportId: 'rep_found_camera',
      claimantUid: 'demo_user_clara',
      finderUid: 'demo_user_marcus',
      status: 'match_detected',
      handoffNotes: '',
      claimantConfirmed: false,
      finderConfirmed: false,
      timeline: [
        {
          status: 'match_detected',
          note: 'Potential match detected (91% correspondence) at SFO Terminal 2.',
          timestamp: '2026-12-07T18:30:00.000Z',
          actor: 'FINDORA Recovery Agent',
        },
      ],
      isSample: true,
      createdAt: '2026-12-07T18:30:00.000Z',
      updatedAt: '2026-12-07T18:30:00.000Z',
    },
    {
      id: 'rec_demo_backpack',
      matchId: 'match_demo_backpack',
      lostReportId: 'rep_lost_backpack',
      foundReportId: 'rep_found_backpack',
      claimantUid: 'demo_user_julian',
      finderUid: 'demo_user_elena',
      status: 'owner_verification_pending',
      handoffNotes: 'Pending Union Station lost property desk verification sign-off.',
      claimantConfirmed: false,
      finderConfirmed: false,
      timeline: [
        {
          status: 'match_detected',
          note: 'Potential match detected (86% correspondence) at Chicago Union Station.',
          timestamp: '2026-12-06T22:00:00.000Z',
          actor: 'FINDORA Recovery Agent',
        },
        {
          status: 'owner_verification_pending',
          note: 'Claimant submitted private ownership answers; awaiting manual confirmation.',
          timestamp: '2026-12-07T09:15:00.000Z',
          actor: 'FINDORA Verification Agent',
        },
      ],
      isSample: true,
      createdAt: '2026-12-06T22:00:00.000Z',
      updatedAt: '2026-12-07T09:15:00.000Z',
    },
  ];
}

function buildSeedNotifications(): AppNotification[] {
  return [
    {
      id: 'notif_demo_1',
      recipientUid: 'demo_user_clara',
      type: 'match_detected',
      title: 'Potential match detected for Silver Rangefinder Film Camera',
      message: 'Sample match (91% correspondence) detected at SFO Terminal 2 Gate D4 Lounge.',
      matchId: 'match_demo_camera',
      read: false,
      isSample: true,
      createdAt: '2026-12-07T18:30:00.000Z',
      updatedAt: '2026-12-07T18:30:00.000Z',
    },
    {
      id: 'notif_demo_2',
      recipientUid: 'demo_user_julian',
      type: 'verification_updated',
      title: 'Ownership verification ready for review',
      message: 'Your private challenge answers for Cognac Full-Grain Leather Backpack are queued for finder confirmation.',
      matchId: 'match_demo_backpack',
      read: false,
      isSample: true,
      createdAt: '2026-12-07T09:15:00.000Z',
      updatedAt: '2026-12-07T09:15:00.000Z',
    },
  ];
}

class DemoStore {
  private reports: InternalReport[] = [];
  private matches: PotentialMatch[] = [];
  private verifications: VerificationSession[] = [];
  private recoveries: RecoveryRecord[] = [];
  private notifications: AppNotification[] = [];

  constructor() {
    this.reset();
  }

  reset(): void {
    this.reports = buildSeedReports();
    this.matches = buildSeedMatches(this.reports);
    this.verifications = buildSeedVerifications();
    this.recoveries = buildSeedRecoveries();
    this.notifications = buildSeedNotifications();
  }

  listPublicReports(): PublicReport[] {
    return this.reports
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublicReport);
  }

  getPublicReportById(id: string): PublicReport | null {
    const found = this.reports.find((r) => r.id === id);
    return found ? toPublicReport(found) : null;
  }

  getInternalReportById(id: string): InternalReport | null {
    return this.reports.find((r) => r.id === id) ?? null;
  }

  createReport(input: Omit<InternalReport, 'id' | 'referenceCode' | 'status' | 'createdAt' | 'updatedAt'>): PublicReport {
    const now = new Date().toISOString();
    const id = `rep_${crypto.randomBytes(5).toString('hex')}`;
    const referenceCode = `FND-${Math.floor(3000 + Math.random() * 6999)}`;
    const record: InternalReport = {
      ...input,
      id,
      referenceCode,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    this.reports.unshift(record);
    return toPublicReport(record);
  }

  updateReportStatus(id: string, status: InternalReport['status']): void {
    const idx = this.reports.findIndex((r) => r.id === id);
    if (idx !== -1) {
      this.reports[idx] = {
        ...this.reports[idx],
        status,
        updatedAt: new Date().toISOString(),
      };
    }
  }

  listMatches(): PotentialMatch[] {
    return this.matches
      .slice()
      .sort((a, b) => b.overallScore - a.overallScore)
      .map((m) => ({
        ...m,
        lostReport: this.getPublicReportById(m.lostReportId) ?? m.lostReport,
        foundReport: this.getPublicReportById(m.foundReportId) ?? m.foundReport,
      }));
  }

  getMatchById(id: string): PotentialMatch | null {
    const m = this.matches.find((item) => item.id === id);
    if (!m) return null;
    return {
      ...m,
      lostReport: this.getPublicReportById(m.lostReportId) ?? m.lostReport,
      foundReport: this.getPublicReportById(m.foundReportId) ?? m.foundReport,
    };
  }

  upsertMatch(match: PotentialMatch): PotentialMatch {
    const existingIdx = this.matches.findIndex(
      (m) => m.lostReportId === match.lostReportId && m.foundReportId === match.foundReportId
    );
    if (existingIdx !== -1) {
      const preservedId = this.matches[existingIdx].id;
      this.matches[existingIdx] = {
        ...match,
        id: preservedId,
        status: this.matches[existingIdx].status,
      };
      return this.matches[existingIdx];
    }
    this.matches.unshift(match);
    return match;
  }

  updateMatchStatus(matchId: string, status: PotentialMatch['status']): void {
    const idx = this.matches.findIndex((m) => m.id === matchId);
    if (idx !== -1) {
      this.matches[idx] = {
        ...this.matches[idx],
        status,
        updatedAt: new Date().toISOString(),
      };
    }
  }

  getVerificationByMatchId(matchId: string): VerificationSession | null {
    return this.verifications.find((v) => v.matchId === matchId) ?? null;
  }

  getVerificationById(sessionId: string): VerificationSession | null {
    return this.verifications.find((v) => v.id === sessionId) ?? null;
  }

  saveVerification(session: VerificationSession): VerificationSession {
    const idx = this.verifications.findIndex((v) => v.id === session.id);
    if (idx !== -1) {
      this.verifications[idx] = session;
    } else {
      this.verifications.unshift(session);
    }
    return session;
  }

  listRecoveries(): RecoveryRecord[] {
    return this.recoveries.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  getRecoveryByMatchId(matchId: string): RecoveryRecord | null {
    return this.recoveries.find((r) => r.matchId === matchId) ?? null;
  }

  saveRecovery(record: RecoveryRecord): RecoveryRecord {
    const idx = this.recoveries.findIndex((r) => r.id === record.id || r.matchId === record.matchId);
    if (idx !== -1) {
      this.recoveries[idx] = record;
    } else {
      this.recoveries.unshift(record);
    }
    return record;
  }

  listNotifications(): AppNotification[] {
    return this.notifications.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  addNotification(notification: AppNotification): AppNotification {
    this.notifications.unshift(notification);
    return notification;
  }

  markNotificationRead(id: string): AppNotification | null {
    const idx = this.notifications.findIndex((n) => n.id === id);
    if (idx === -1) return null;
    this.notifications[idx] = {
      ...this.notifications[idx],
      read: true,
      updatedAt: new Date().toISOString(),
    };
    return this.notifications[idx];
  }
}

export const demoStore = new DemoStore();
