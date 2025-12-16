export interface SelfProof {
  attestationId: number,
  proof: {
    a: [
      string,
      string
    ],
    b: [
      [
        string,
        string
      ],
      [
        string,
        string
      ]
    ],
    c: [
      string,
      string
    ],
    curve: string,
    protocol: string
  },
  publicSignals: string[],
  userContextData: string
}
