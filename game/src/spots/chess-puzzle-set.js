// The problems of the chess table at La Șahiști: 360 puzzles from the Lichess puzzle database
// (https://database.lichess.org/#puzzles, CC0), picked and checked by tools/chess/build-puzzles.mjs. Do not edit by hand.
// One line per puzzle: Lichess id | FEN before the opponent's move | moves (the opponent's first) | rating | themes
// (m1 m2 m3: mate in one / two / three, f fork, p pin, s skewer, d discovered attack, x sacrifice; the first is its bucket).
export const PUZZLE_SET = `
00R2A|2kr1b1R/p5p1/8/3P1p2/8/4B3/PPPK1P2/8 w - -|c2c4 f8b4 d2d3 d8h8|788|d
02ejp|8/8/1kN3R1/6Bp/b3pp1P/2K2P2/6r1/8 b - -|a4c6 g5d8 b6b7 g6g2|1121|d
02lbA|r5k1/pp1q1ppp/2n2b2/3N4/8/8/PPP2PPP/R2QN1K1 b - -|f6b2 d5f6 g7f6 d1d7|1097|d
02yoc|4k3/7R/1pp3r1/8/P3r2p/1B3K2/1PP5/8 b - -|e4b4 b3f7 e8e7 f7g6|982|d,f
03sFl|r1b2rk1/1p3ppp/p3p3/3p4/3Q4/3B4/PPq2PPP/1R3RK1 b - -|c2d2 d3h7 g8h7 d4d2|1057|d
04I5l|5k2/5bp1/7p/p2r4/2KB4/1PP1R1P1/P6P/8 w - -|e3f3 d5f5 c4d3 f5f3|1130|d
04Q2g|1r6/1p2rppk/p2ppn1p/8/5P2/P1B1P2P/1P3P1K/R5R1 b - -|f6e4 g1g7 h7h8 g7f7 e4c3 f7e7|1113|d
04yLX|6k1/5pp1/5q1p/2p2P2/1p1r4/1P3Q1P/2P1RKP1/8 b - -|d4d1 e2e8 g8h7 f3d1|1166|d
051P5|1r6/4Qp1k/6pp/8/3b4/Pb1q1NP1/5PBP/5RK1 w - -|e7d6 d4f2 f1f2 d3d6|1160|d
05T09|r1b2rk1/1pp1nppp/pq6/7Q/P3N3/2P5/1PB2PPP/R4RK1 b - -|b6g6 e4f6 g7f6 c2g6|1123|d
05nfZ|N7/1p2b3/2np2kp/p1p1pqp1/8/P1Pr3P/1PQ2PP1/1R3RK1 w - -|g2g4 d3g3 f2g3 f5c2|1022|d
086ae|r2q3r/p3kppp/3bb3/1B6/8/4N3/PP1Q1PPP/R4RK1 w - -|f1e1 d6h2 g1h2 d8d2|912|d
08iVK|5r2/2pk3p/p5pP/3Pp3/P3np2/2pK4/2P5/1r1B1RR1 b - -|e4g3 d1g4 d7d6 f1b1|1182|d
09F6W|r5rk/pb3p2/1p2p3/4n3/3p4/4PN2/PP2B1P1/R4RK1 w - -|f3e5 g8g2 g1h1 g2e2|1106|d,f
09bLP|4r1k1/1p4p1/p6p/3p4/3Pq2P/4P3/PP3QP1/4R1K1 w - -|f2f4 e4f4 e3f4 e8e1|1156|d
009zS|r3r1k1/1p3p1p/p1p3p1/8/6bP/Q3b3/PP2B1P1/R3K2R w KQ -|g2g3 g4e2 e1e2 e3c5 e2f3 c5a3|1457|d
00AFG|r4rk1/2q2ppp/p3bp2/2P2N1Q/Ppp5/8/1PP2PPP/R2R2K1 b - -|c7c5 f5h6 g7h6 h5c5|1560|d
00AdI|3r4/4kp1p/1PQ1p1p1/p3b3/1p2P2P/1P6/6PK/8 w - -|h2h3 d8d3 g2g3 d3g3 h3h2 g3c3|1289|d
00kZF|r3r3/1p1n2pk/2p1pq1p/2P5/1p2R3/P2Q1N1P/5PP1/R5K1 b - -|f6a1 e4e1 h7h8 e1a1|1325|d
013hi|2k5/bpp2B2/p1np4/4pR2/PP2P1q1/1NPP2P1/5RK1/8 b - -|a7f2 f7e6 c8d8 f5f8 d8e7 e6g4|1267|d,f
019Oa|3q4/5kpp/p1p5/1p1n4/2p1Q1P1/P6P/1PPB4/1K6 w - -|e4h7 d5f6 h7f5 d8d2|1604|d
01JzG|8/2k5/8/1r2p2R/6p1/3K4/1p4PP/1N6 w - -|h5g5 e5e4 d3c2 b5g5|1352|d
01KFo|5rk1/ppq2ppp/3bp3/3p1nP1/3P3P/2P1B3/PP2Q1P1/R4RK1 w - -|h4h5 d6h2 g1h1 f5g3 h1h2 g3e2|1338|d,f
01dGR|6k1/1p3p2/2p1bQP1/p3Pp2/2P5/1P6/3q1PK1/8 b - -|d2h6 g6f7 e6f7 f6h6|1442|d
01iLZ|2r3k1/6pp/2b5/3R4/3P4/R3P1BP/5P1K/1r6 w - -|a3c3 b1h1 h2h1 c6d5 h1h2 c8c3|1637|d
01tjv|4rr1k/2p3pp/p2P4/1p3p2/1P4n1/1BP1qP1R/P4QP1/R5K1 w - -|f3g4 e3f2 g1f2 f5g4 f2g1 g4h3|1401|d
029k3|r2q2k1/1p2b1pp/2pp4/p3p3/2P1P1b1/P1N2N2/QP4PP/5RK1 b - -|d8b6 c4c5 g8h8 c5b6|1678|d
02LLO|6k1/3q1p1p/6p1/3nN3/3Q4/P7/2RK1PPP/3r4 w - -|d2d1 d5c3 c2c3 d7d4|1280|d,p
02z15|r6k/qb3Q1p/p4p2/2p5/1P6/2P2N2/P4PrP/R3R1K1 w - -|g1g2 b7f3 g2f3 a7f7|1544|d
03Bwi|2k4r/p1p3b1/Pp1p4/1P1P1b1p/2B1rBp1/6P1/5P1P/2R2RK1 w - -|c4d3 e4f4 g3f4 f5d3|1285|d
003wQ|2r2rk1/6pp/3Q1q2/8/3N1B2/6P1/PP1K3P/R4b2 w - -|a1f1 f6d6 f4d6 f8f1|1895|d,p
00Kia|5r1k/4n1pp/1p6/pP5Q/P2pB2K/6P1/2P4P/4q3 b - -|g7g6 h5e5 h8g8 e4d5 e7d5 e5e1|1717|d,f
00P81|6k1/5p2/4p2p/3pPP2/1R5P/7r/2B5/2b2K2 b - -|h3c3 b4b8 g8h7 f5e6 c3c2 e6e7|2285|d,x
00dqP|r1b2rk1/5p1p/p3pP2/1p1p4/5q1n/1P5P/P1P1QPB1/1K1R2R1 b - -|f4f6 g2d5 h4g6 d5a8|1839|d
00vUf|3R4/p4pkp/2p5/6p1/1P1B4/r3PP2/2r3PP/5K2 b - -|g7g6 d8d6 f7f6 d6f6 g6g7 f6c6|2182|d
0191t|6k1/1p3r2/p1p1p3/4Pqpp/3P4/1P4QP/P4PP1/4R1K1 w - -|e1e3 h5h4 g3f3 f5b1 g1h2 f7f3|1792|d
02Plz|7k/q3r1b1/4N1pp/5p2/7P/1Q2P1P1/8/3R2K1 w - -|e6g7 e7e3 d1d8 e3e8 g1g2 e8d8|2065|d
03tCg|2r2rk1/1p3pqp/p1n3p1/3p2N1/3P1PR1/P2Q3P/1P4P1/2R3K1 w - -|f4f5 c6e5 d4e5 c8c1 g1h2 g7e5|1922|d
04Qe0|8/pp3k2/1npQ4/3pP3/8/2P1b3/PP2b2q/1K1R1B2 b - -|e2d1 e5e6 f7f6 d6h2|1862|d
04Qx2|2rq1rk1/3p3p/pb2p1B1/1p2P3/6Q1/P5P1/1n3PP1/2R2RK1 b - -|d8e7 g6e8 e7g7 g4g7 g8g7 c1c8|2181|d
04Vom|r1bQ4/3p2pk/3B1p1p/pNP2P2/P3q3/3n4/1P4PP/R4RK1 w - -|d6f8 c8b7 f1f3 a8d8|1890|d
04aiA|2r5/5p1p/p2q1kr1/3p4/Q3P3/5N2/P4PPP/3R2K1 b - -|d6f4 e4e5 f6g7 a4f4|1857|d
04q2K|2rqr1k1/p2n1p2/1p2P2Q/2p2p1P/3p4/3P2P1/PPP2PK1/R3R3 b - -|d8f6 e6d7 f6h6 e1e8 c8e8 d7e8q|1960|d,f
04q9k|rnb2rk1/pp6/4p2p/3p4/3P4/PPqB2QP/5PP1/R4RK1 b - -|g8f7 d3g6 f7g7 g3c3|1947|d
05FMy|5q1k/6p1/2Q1R2p/p1p1p3/3r4/6P1/5PK1/8 b - -|f8f5 c6c8 h8h7 e6h6 h7h6 c8f5|1783|d
003jb|r3kb1r/p4ppp/b1p1p3/3q4/3Q4/4BN2/PPP2PPP/R3K2R b KQkq -|c6c5 d4a4 a6b5 a4b5|1067|f
00Aas|3r1rk1/1p2q1pp/5p2/8/1P1n4/6Q1/PPbB1PPP/R2B1RK1 w - -|d1c2 d4e2 g1h1 e2g3 f2g3 d8d2|1128|f
00Ta0|4k3/1R6/6p1/4Np1p/7P/2r3PK/5b2/8 w - -|e5g6 c3g3 h3h2 g3g6|1163|f
00cud|8/5p2/6p1/1p1N1k2/1PbK4/2P3P1/8/8 b - -|c4f1 d5e3 f5e6 e3f1|989|f
00eB8|4rb2/2p1q2k/p1Pp2p1/1p1Q3p/7P/2P2R2/PP4P1/1K6 b - -|f8h6 f3f7 h6g7 f7e7|1044|f
014vH|4k3/pp3p1Q/1q2pP2/3p4/3P4/bP3NN1/r1n3PP/5RK1 w - -|f3e5 b6d4 g1h1 d4e5|1161|f
01FCo|1k2r2r/1Pp2pb1/1n1p3p/3Pq1p1/1Q1NP3/2P2P2/P4R1P/R3K3 b Q -|g7f6 d4c6 b8b7 c6e5|967|f
01GXf|r3k2r/pR2bppp/4p3/3N4/8/8/P4PPP/4R1K1 b kq -|e7f6 d5c7 e8f8 c7a8|1141|f
01lB9|1qkr3r/pp1b2p1/5p2/3Pn2p/2Pp1B2/P2B2P1/1Q3P1P/1R3RK1 w - -|b2d4 e5f3 g1g2 f3d4 f4b8 c8b8|944|f
01uSL|q7/5pkp/1n2pnp1/2p1p3/1p6/1P1PNN1P/2PQ1PP1/6K1 w - -|f3e5 a8a1 e3f1 a1e5|1173|f
01yqP|2k5/5p2/p1B2p2/8/2P1N1K1/3p2P1/PP6/5r2 w - -|c6a4 f6f5 g4h3 f5e4|1150|f
02Jv8|1r4k1/p2R2pp/1pN1p3/8/8/8/bP3PPP/6K1 b - -|b8c8 c6e7 g8f8 e7c8|833|f
02TQx|6k1/5pp1/7p/2N5/2R1N3/5nPK/5P1P/6r1 w - -|h3g4 f3e5 g4f4 e5c4|1100|f
02bRz|4r1k1/3pqpp1/5r2/Q7/8/4BN2/PP3nPP/3R1K1R w - -|e3f2 e7e2 f1g1 e2d1|1002|f
02lQd|8/p1B5/1pn3k1/2p4p/3b3K/5P2/P7/3R4 w - -|d1e1 d4f2 c7g3 f2e1|1154|f
00IUT|1r2r1k1/ppp1q1pp/4b3/4P3/1Q1p1P2/8/P5PP/R1BR2K1 w - -|d1d4 c7c5 b4a3 c5d4 a3e7 e8e7|1510|f
00Rmm|2rr2k1/5ppp/p7/1p1nP3/1B1P1PP1/PK5P/4R3/3R4 w - -|e2c2 c8c2 b3c2 d5e3 c2d3 e3d1|1415|f
00SCA|8/2Q5/2p2nk1/8/2r2K2/8/8/8 w - -|f4e5 c4e4 e5d6 f6e8 d6d7 e8c7|1430|f
00Tll|5r1k/1pp3p1/7p/pP1N4/P3P3/2PP3P/3BnbPK/R7 w - -|d5c7 f2g3 h2h1 g3c7|1467|f
00Uwn|3r1rk1/p1p2pbp/1p4p1/7n/4P3/1P2BP1q/P1B3QP/3R1R1K b - -|h3h4 e3g5 h5g3 g2g3|1655|f
00UyQ|4r1k1/p1p2pp1/1p5p/2Q1P3/5r1q/5R2/P3B1PP/R5K1 w - -|c5c7 f4f3 g2f3 h4d4 g1g2 d4a1|1559|f
00Ybq|2rr4/4kp2/p3p2q/1p3nNP/3PQP2/P1N5/1P3K2/6R1 b - -|d8d4 e4b7 d4d7 b7c8|1238|f
00huW|8/3k4/p6p/1p2Q1pP/3P2b1/1PP2qP1/P3p3/1K2R3 w - -|d4d5 f3d3 b1b2 d3d2 b2a3 d2e1|1529|f
00jPH|1k1r3r/1b1p1p2/p3p3/1p2Pn2/3n2Np/P1Q5/1P3PPP/1B2NRK1 w - -|b1f5 d4e2 g1h1 e2c3|1367|f
00oQO|5rk1/1p4pp/p7/3R1N2/4rn2/6KP/PPR2PP1/8 w - -|d5d4 f4e2 c2e2 e4e2|1512|f
00pVS|r1b1kbnN/ppp3pp/3p4/8/8/2NP4/PPP4P/R2QKBq1 b Qq -|c8h3 d1h5 g7g6 h5h3|1320|f
01EEp|5r1k/2p3p1/7p/p4N2/Pb1B1n2/3B1b2/1PP4P/R5K1 b - -|f4d3 d4g7 h8h7 g7f8 b4f8 c2d3|1420|f
01TRg|4k3/6R1/4B1K1/1r4p1/6P1/8/3b4/8 b - -|d2c3 e6d7 e8d8 d7b5 c3g7 g6g7|1489|f
01acW|2kr4/ppp4p/6p1/5p2/1bPrp3/1P1P3P/P1B1KPP1/3R3R w - -|d3e4 d4d2 d1d2 d8d2 e2f3 d2c2|1647|f
01cmV|2rqr1k1/1b2bp1p/p3p1pQ/4P3/1p2N3/8/PPB2PPP/2R2RK1 b - -|c8c2 e4f6 e7f6 e5f6 d8f6 c1c2|1683|f
006om|1r3k2/5p1p/2p1pp2/P2n4/2r1N3/P4PK1/2R2P1P/2R5 b - -|c4a4 e4c5 a4a5 c5d7 f8g7 d7b8|1783|f
008lc|7k/pb1qn2n/1p2R2Q/2p2p2/2Pp4/3B4/PP3PrP/4RK2 b - -|g2g7 h6g7 h8g7 e6e7 d7e7 e1e7|1912|f
00ZDZ|8/pp4k1/2p3p1/3nRr2/3P1Pp1/2P3K1/PP6/5R2 w - -|g3g4 f5e5 d4e5 d5e3 g4f3 e3f1|1702|f
00cxg|r2qk2r/1p2bpp1/p2pp3/8/4b2P/4B3/PPPQB3/2K3RR b kq -|g7g6 d2d4 e4h1 d4h8 e8d7 h8d8|1948|f
00mF3|1r6/6k1/b2p1p2/2qP1Pp1/1pP1P1P1/3Q4/3BK3/7R w - -|d3h3 c5c4 e2f2 c4e2 f2g1 e2d1|2128|f
01qBb|4rk2/1p2n3/1N2b3/pN2b1pB/P1P1pp2/8/1P3PP1/3RK3 b - -|e6f7 b6d7 f8g7 h5f7|1761|f
01yU9|4r1k1/pp3ppb/1qpb4/3pnPP1/3N4/2N4Q/PPPB2B1/R5K1 w - -|d2e3 b6b2 a1f1 b2c3|1950|f
022dV|r2q1rk1/ppp2ppp/5b2/4N3/1n1P2Q1/2N5/PP4PP/R1B2RK1 w - -|c3e4 d8d4 g1h1 f6e5|1866|f
02NG2|2k4r/Qp3p2/2p3pp/4q3/8/5P2/Pr3P1P/3RR2K b - -|e5c7 a7d4 h8d8 d4b2|2084|f
02ZFk|3Q1k2/8/8/2P5/1n5P/5q2/5P2/6K1 b - -|f8g7 d8d4 g7f7 d4b4|1788|f
02hgn|R4r1k/5rq1/1p1p3p/1P4NQ/2PppP2/3n4/6PP/R6K b - -|f7f4 g5e6 f8a8 a1a8|2197|f
030Dh|8/7p/8/P1b3k1/6p1/1PN2pK1/8/8 b - -|h7h5 c3e4 g5f5 e4c5 h5h4 g3f2|1747|f
034pK|3R4/1q3p1k/p1b1r1pp/5Q2/1P3P2/5B2/P5PP/6K1 w - -|f3c6 b7b6 f5c5 b6d8|1758|f
0376X|r4rk1/p1pR1pb1/2p2p1p/2q1pQ2/4P3/2N5/PPP2PPP/R5K1 w - -|d7c7 c5b6 c7d7 b6b2 a1d1 b2c3|1706|f
03C7W|6k1/5pp1/5b1p/2R5/P7/2pK1P1P/3r4/1R6 w - -|d3e3 f6d4 e3e4 d4c5|1712|f
00Hut|r4rk1/4p1bp/3p2p1/q1pP1P2/4QP2/4B3/1p5P/1BKR3R w - -|c1c2 a5c3|1179|m1
00Pw1|5r1k/2p3Rp/3p4/p2Pn3/1p2B3/1P6/PKP2r1P/6R1 b - -|f2e2 g7h7|998|m1
00fZM|5rk1/1q3r1p/3p2RQ/3p4/3B4/2P2P2/P5PP/6K1 b - -|h7g6 h6h8|984|m1
00jPw|r3r1k1/ppp2p2/1b5Q/3PP2n/2B3bq/2N5/PP4PP/R4R1K w - -|f1f7 h5g3|1130|m1,p
00pmn|8/P6p/6p1/1k6/3pq3/1PP5/6PP/3Q2K1 w - -|d1d4 e4e1|904|m1
00u3h|8/2p2rkp/1p4p1/p2PQ3/2P3P1/1P1q1B1P/P1n3K1/8 b - -|g7h6 g4g5|1178|m1
01Xg6|B2Qnk1r/p1p2pp1/6q1/2b5/5B2/2P2Np1/PP2P2P/R4R1K w - -|b2b4 g3g2|1196|m1
01akv|7r/p1Q2k1p/1p4p1/2pq1r2/3p4/2PP4/PP3P1P/4RRK1 b - -|f7f6 c7e7|1006|m1
01bwq|r1b2k1r/pppq1ppp/1n6/1B1PQ1B1/8/2P5/P4PPP/R3K2R b KQ -|d7d6 e5e8|1181|m1
01p5M|1r6/p1p2n2/1pk2Pp1/6r1/8/2N5/PPP4K/3R1R2 w - -|f1g1 b8h8|1139|m1
022Dh|5r2/p3p1kp/1p4p1/4rp2/2P5/3P1Q1P/R3K1P1/2q2BNR w - -|e2f2 c1e1|1184|m1
02Pxu|6k1/R7/6K1/7P/8/6p1/8/7r b - -|g3g2 a7a8|839|m1
02Zr8|2k5/p1p2ppp/2R5/8/8/6Pb/PPQ1qb1P/R5K1 w - -|g1h1 e2f3|1165|m1
02k1g|6k1/2R4p/6p1/5p2/4nP2/4NK2/r5PP/8 w - -|g2g4 a2f2|1011|m1
02m0s|8/p3kpp1/8/3R1r2/8/4P1Q1/PPr4n/5K1R w - -|f1g1 f5f1|1163|m1
00CWE|3r4/1p4p1/2pBkbBp/p1P5/3rp3/P7/1PK2P2/4R3 b - -|e6d5 g6f7|1496|m1
00H1C|r3r3/1kpRnqpp/p4p2/Qp2P2P/1N6/4Pb2/PPP3P1/2K2R2 b - -|e7c6 a5c7|1258|m1
00HXr|2k4r/Q1p2pp1/5n2/3rNq2/4p2p/6Pb/PPP1BP1P/R3R1K1 b - -|h4g3 a7a8|1465|m1
00Mbv|2k2b1r/pp3ppp/1n6/BN2p1P1/2Q1Nn1P/8/PP3P2/2KR4 b - -|b6c4 d1d8|1463|m1
00Qqp|6k1/8/p3P1p1/8/8/2P3PP/1r5r/R3RK2 w - -|e6e7 h2h1|1673|m1
00fXd|8/Q5b1/p2kp3/1p2qpN1/1P6/P7/4nPP1/5K2 b - -|d6d5 a7c5|1346|m1
00qoE|1n1q2rk/p3b1p1/1pr1p1RB/2p1P3/4N3/2PP1N1P/P3B2K/6R1 b - -|g7h6 g6h6|1277|m1
00y2j|3r4/1pB3kp/2b1Pp2/1pN2RpK/1P6/7P/6r1/8 w - -|c7d8 c6e8|1562|m1
0184P|1r6/3R2p1/p5kp/1p2p2N/2Pn2K1/1P6/P5PP/8 b - -|b5c4 d7g7|1208|m1
01N7F|6k1/Q7/6p1/2p4p/P6P/1P3qPK/2P5/8 w - -|a7c5 f3h1|1369|m1
01iWy|r1b5/ppp3pp/3k4/4p2Q/1q5P/3B4/P2KR3/4R3 w - -|d2e3 b4f4|1444|m1
023qj|r1b1Q1kr/pp1p1p2/5Bnp/1q4p1/5p2/8/PPP3PP/2KR3R b - -|g8h7 e8f7|1252|m1
0252h|r2qkb1r/p5pp/2p1p3/3p1n2/3P4/2P2Q1P/PP4P1/RNB2RK1 b kq -|f5h4 f3f7|1313|m1
02Am1|8/2P1R3/5k2/1B1p4/N2Ppn2/4K3/2r5/8 w - -|c7c8q f4g2|1692|m1
02btz|r6k/1pq3pp/p1n5/4Np1b/7Q/1B6/PP3PPP/3R2K1 b - -|h5d1 e5g6|1581|m1,p
01hf5|8/1p4kp/5Qp1/3pP2r/4qP2/8/P1rB1R2/6K1 b - -|g7h6 f6f8|1809|m1
05V7Z|Bn2r1k1/p4ppp/3p4/2p3bP/3p2P1/1P1Q4/1PP1N2q/R2NK3 w Q -|d1f2 h2g1|1914|m1,p
089y1|3r2k1/1p3ppp/4p3/P1B1P3/1QN1qP2/5n2/5PRP/5K2 w - -|c4d6 e4d3|1741|m1
09nQI|6k1/8/4p2p/2b1P3/1p6/5qNp/PR1Q3B/6K1 w - -|d2f2 f3g2|1794|m1,p
0CvtI|r2b2k1/6r1/pp6/3b3Q/4pP2/N3B2R/P5PK/q7 b - -|a1a2 h5e8|1717|m1
0H8LG|2k1r3/ppp2ppp/b7/3p4/P2P1b2/1BN1rP2/1PPK2PP/R2R4 w - -|c3d5 e3d3|2089|m1
0HtsP|r2q1rk1/pp2b3/5p2/4B1NQ/3p4/3P3b/PP4PP/R5K1 b - -|f6g5 h5g6|1703|m1
0JK5u|8/2Q1kpp1/8/p3pPq1/2pp1nB1/Pr1P2K1/5P2/7R b - -|e7f6 c7d8|1862|m1
0ND4d|r1bqrb1k/pp4B1/2p2pQ1/4nN2/3P4/2P5/PP3PPP/R4RK1 b - -|h8g8 f5h6|1831|m1
0Ny25|2rR3k/1b2Q2p/p5p1/1p2Pp2/5P1P/P7/BP3qP1/7K b - -|c8d8 e7f6|1823|m1
0OTQL|3k4/1p6/1Pp2p2/2P2B2/2qPQ2P/K7/3b4/8 w - -|e4d3 d2c1|1811|m1
0UEEc|7k/3q1K2/7p/7Q/8/5P2/8/8 w - -|f7g6 d7e6|1949|m1
0UIWo|4kb1r/pp2p1pp/2r2p1B/3Q4/1q6/2N5/PP3PPP/2KR3R b k -|g7h6 d5h5|1704|m1
0XvGG|6k1/6p1/2B1pp2/7b/3PPK1p/1r3P1P/R5P1/8 w - -|d4d5 g7g5|1906|m1
0aZ41|2q1r2k/1r3R1p/p1p1QNpB/1pb1P3/8/8/PPP2PPP/4R1K1 b - -|c8e6 h6g7|1809|m1
00CtS|Q5k1/5q2/p2p4/b1p1pr2/P7/6P1/4KP1R/8 b - -|g8g7 a8h8 g7g6 h8h6|993|m2
00LNB|kr6/1pR4p/p4R2/n2r4/P3p3/4B3/6PP/6K1 b - -|d5d3 f6a6 b7a6 c7a7|1051|m2,x
00Tya|r4rk1/6pp/1p1Bp3/p7/P1PP4/4nqP1/2QR3P/4R1K1 w - -|c2a2 f3f1 e1f1 f8f1|1095|m2,x
00sw5|3r2k1/1p3pp1/pq1b3p/3P4/P7/3Q1N2/1r3PPP/R2R2K1 w - -|a1b1 b6f2 g1h1 f2g2|1168|m2
01NfS|r3k2r/pp2bppp/2pQ4/2Bn4/6P1/3P4/PPP4P/1K2R1Nq b kq -|a8d8 e1e7 d5e7 d6e7|1157|m2
01WoU|6k1/1p4pp/p3r3/2b1r3/5N2/2P5/PP2n1PP/2B1RR1K w - -|f4e6 e2g3 h2g3 e5h5|1137|m2,x
01awh|3r3k/pQ2b1pp/8/8/2p2q1n/2B2p2/PP3P1P/1K4NN w - -|b7e7 d8d1 b1c2 f4c1|1120|m2,f
01q3y|rnb2r2/ppp2B1k/3p3p/2b4Q/4P3/3P4/PP1NKPPP/q7 b - -|a1b2 h5g6 h7h8 g6h6|1133|m2
01w3s|r4r1k/ppp1q1pp/6N1/5Q2/2B5/2P5/P1P2PPP/2KR4 b - -|h7g6 f5h3 e7h4 h3h4|1171|m2
01wS5|b5rk/6p1/qNpQR2p/5p2/3P4/5P2/1P4PP/6K1 b - -|a6b6 e6h6 g7h6 d6h6|946|m2,x
026wE|1rbr2k1/ppN2ppp/3p4/4n2q/8/1B4Q1/PPP2PPP/3RR1K1 w - -|e1e5 h5d1 e5e1 d1e1|929|m2
02AKn|7k/p4Qqp/3b2p1/3B4/8/5R2/PP3PPK/2r5 w - -|g2g3 g7h6 h2g2 h6h1|1046|m2
02BZl|2k5/2p2B2/pp3Q1p/1K2p3/1B2P3/3r1Pr1/P1q5/R2R4 w - -|b5a6 c2a4 b4a5 a4a5|1183|m2,f
02EhR|3rk2r/pp3pp1/4p3/4P2p/q2nQ2P/P3B3/5PP1/R4RK1 w k -|e4b7 d4e2 g1h1 a4h4|943|m2,d
02HLs|8/5Bk1/8/3bq3/2p5/2P2Rp1/1P4P1/5R1K w - -|f7d5 e5h5 h1g1 h5h2|1078|m2,f
005Bm|4rk2/p1q5/1p3Q1b/8/1p5N/2P1p3/P3P3/2K5 b - -|c7f7 h4g6 f8g8 f6h8|1284|m2,p
006pe|r4r2/2q1NN2/4bQpk/2n4p/pp5P/8/1PP2PP1/2KR3R b - -|e6f7 e7f5 h6h7 f6g7|1612|m2,p
009BH|3r2k1/6p1/4Q3/4B3/1p3P2/4PKP1/3q4/8 b - -|g8h8 e6h6 h8g8 h6g7|1400|m2,p
00KHR|8/6pk/1Q1p2n1/4p3/2P3P1/P2PP2P/1B4K1/4q3 w - -|g2f3 g6h4 f3e4 e1h1|1447|m2
00KYU|3r4/p2n2kp/1p2Bpp1/2r2N2/4q3/6QP/P5P1/5R1K b - -|g7f8 g3d6 f8e8 d6e7|1289|m2
00MFe|3r3k/p5pp/2r2q2/2p4Q/8/8/P5PP/3R1R1K b - -|d8d1 h5e8 f6f8 e8f8|1253|m2
00NUS|4rk2/pbp2pp1/1p1b4/3P1q2/QPBPN3/1KP2P2/P5r1/R3R3 w - -|e4d6 f5c2 b3a3 c2b2|1244|m2
00TQf|4r1k1/p1R1n2p/4N3/5rK1/8/6PP/P3R3/8 w - -|g5g4 h7h5 g4h4 e7g6|1230|m2
00WqT|r4r2/1ppb1p2/p2p2pk/5P2/4P3/2PBB1R1/PKP2P1q/8 b - -|h6h5 d3e2 h5h4 e3g5|1655|m2
00YbZ|b6k/8/6p1/4q2p/1Q3r1P/P1N3R1/1PP3PK/8 w - -|b4b6 f4h4 h2g1 e5e1|1380|m2,p
00ZEc|1r3bk1/5p2/3P1qRP/r1n1p3/ppB5/P2Q1P2/1PP5/1K6 b - -|g8h7 g6g7 h7h6 d3h7|1691|m2
00k2Z|5rk1/8/8/p1pR4/P1Pb4/1P1p2P1/6P1/1R3K2 w - -|f1e1 d4c3 e1d1 f8f1|1618|m2
00mRr|8/2Q2kpp/1p1p2r1/1PnN4/2P1n3/6P1/1r3PK1/8 b - -|f7e6 c7e7 e6f5 d5e3|1686|m2
00ouE|2r5/2r3k1/1p2pp1p/p2pQ1p1/3P4/4P1P1/PPq2P1R/KR6 w - -|e5e6 c2b1 a1b1 c7c1|1403|m2,x
00qk4|3r4/ppN1kppp/5n2/8/1n3Nb1/4P3/1B3PPP/R3KB1R w KQ -|a1c1 b4c2 c1c2 d8d1|1602|m2,x
00FND|8/1P6/8/7p/3P4/3k1p1P/4p3/3K4 w - -|d1e1 d3e3 h3h4 f3f2|1915|m2
00IUW|8/Q1p1r1kp/5pp1/3P3r/4P3/2N2bPq/PPP2R1P/5RK1 w - -|a7e3 h3g3 h2g3 h5h1|1708|m2,x
00NEO|4qr2/pR1b2pk/5p1p/4pPP1/3bB3/3P3Q/P1r4P/4BR1K b - -|d7c6 h3h6 h7g8 h6g7|2029|m2,p
00Se9|5rk1/pp1n2r1/3p2N1/2pQ4/2P5/4P1P1/qP2KPP1/7R b - -|g7f7 g6e7 g8g7 d5g5|1838|m2,p
00TRo|5q1k/2r3p1/1p2p2b/3p2NQ/3P4/1p6/5R2/6K1 b - -|f8b4 h5e8 b4f8 f2f8|1724|m2
00Ueq|r1b2rk1/pp4b1/n1pqp1Q1/4p3/2P2PP1/P2B4/1P6/R1B1K2R b KQ -|f8f6 h1h8 g8h8 g6h7|1778|m2,p,x
00Wyh|2r5/8/8/pNp1r2p/3kNppP/1P1P4/2R2K2/8 b - -|d4d3 c2d2 d3e4 b5d6|1713|m2,x
00rqm|2r2r1k/3b3n/p6q/1p1nN3/7P/3P2Q1/PPP2P2/1K4RR b - -|d7f5 g3g8 f8g8 e5f7|1850|m2,x
00yzf|3rk3/3N2R1/4P1pr/3pP3/2p5/6p1/PP6/2K5 b - -|g3g2 d7f6 e8f8 g7f7|1832|m2
012LI|6k1/p4p1p/4bp2/1p2p3/3r4/KP1nQPN1/P5B1/8 w - -|g2f1 d4a4 b3a4 b5b4|2232|m2,x
01G4i|6r1/1pp2rpk/p4nR1/3qpP1P/8/2P3Q1/PP3P1K/6R1 b - -|f6h5 g6h6 g7h6 g3g8|1838|m2,d
01g9c|r4rk1/ppq3pp/8/3pn1B1/8/3B1N1b/PP2NKPb/2RQR3 w - -|c1c7 e5g4 f2f1 f8f3|2098|m2,p
01lcr|2r3k1/5p1p/4pnpP/Bb1p4/p2P3Q/q2BPP2/1rPK2P1/3R3R w - -|h4f6 a3d3 d2e1 d3e3|1701|m2,p
01mLC|7k/p1q4p/5Pp1/1ppb4/3n1PQ1/2KP4/PP6/2R4R w - -|h1e1 c7a5 b2b4 a5b4|1772|m2
01wIv|3r4/p5R1/8/2p2p1k/2K1rB2/2P2bR1/PP3P2/8 w - -|c4b3 f3d1 b3a3 e4a4|1702|m2
00gNl|6k1/5R2/pp4p1/2p4p/7P/1P1r4/P3r1PK/5R2 b - -|d3d2 f7f8 g8h7 f1f7 h7h6 f8h8|820|m3
00l68|3k2Q1/q7/3pB1p1/2pP1p2/2P2P2/rp2PK1P/8/8 b - -|d8c7 g8c8 c7b6 c8c6 b6a5 c6b5|1190|m3
01S2P|r4rk1/5qpp/p1p1p3/3pB3/6Q1/8/PPP2PPP/R3R1K1 w - -|e1e3 f7f2 g1h1 f2f1 a1f1 f8f1|945|m3,f,x
01pl8|3r4/pR1N2p1/2p2p1k/4p2p/2B1Pn1N/1P6/P1P2PPP/3R2K1 w - -|d7f6 d8d1 c4f1 f4e2 g1h1 d1f1|1069|m3,p
02zar|r1bk1r2/pppp2pp/8/2PNnq2/5Q2/8/PPP3PP/R1B1R1K1 w - -|f4e5 f5f2 g1h1 f2f1 e1f1 f8f1|1160|m3,x
033rG|5r1k/1p3qbp/6p1/2P5/1P1Q4/8/6PP/3R1NK1 w - -|d4d6 f7f2 g1h1 f2f1 d1f1 f8f1|1183|m3
034yb|3r1r1k/p1p2p1P/4p1p1/4P3/2n4Q/P3BK2/q5P1/nR6 b - -|c4e3 h4f6 h8h7 b1h1 h7g8 h1h8|1185|m3
038TX|3r2k1/5ppp/brn1p3/2Q5/8/Rp1q1NB1/3N1PPP/1R4K1 w - -|c5b6 d3b1 d2b1 d8d1 f3e1 d1e1|1140|m3,f,x
03xmY|1RQ2bk1/7p/3p1rp1/2p5/P1P1p3/8/q4PPP/1R4K1 w - -|c8c6 a2f2 g1h1 f2f1 b1f1 f6f1|1162|m3,x
054x7|r2n4/pbp1N2k/1p2p2p/8/4P3/3B2R1/PPP5/1K6 b - -|h7h8 g3g8 h8h7 e4e5 b7e4 d3e4|1172|m3,d
05nsE|r4rk1/ppn3p1/1np1p1B1/4p3/2PP1q2/1P4R1/PB4PP/R2Q2K1 w - -|d1h5 f4f2 g1h1 f2f1 a1f1 f8f1|1173|m3,f,x
06X5t|5rk1/p4q1p/1p4p1/4Q3/8/P1P1P3/1P4PP/R5K1 w - -|e5e4 f7f2 g1h1 f2f1 a1f1 f8f1|1082|m3,x
074BS|3r1r1k/1b2npR1/p3pq2/1p1p2Rp/4P3/8/PPPQB2P/7K b - -|e7g6 g5h5 h8g7 d2h6 g7g8 h6h7|1163|m3,x
07YH3|7k/p4p1p/4rp2/4q3/2Q5/1P6/P4PPP/3R1K2 w - -|c4d4 e5e2 f1g1 e2e1 d1e1 e6e1|1169|m3,x
07ZWX|6k1/pp4p1/2p5/5r2/4n2Q/8/PPq2PPP/4R1K1 w - -|h4e4 c2f2 g1h1 f2f1 e1f1 f5f1|965|m3,x
00J1t|r1qr3k/pp3pB1/1np1pb2/8/3P3P/2N2PR1/PP1Q2P1/2KR4 b - -|f6g7 d2g5 d8g8 g5h5 g7h6 h5h6|1692|m3
00JR7|r4rk1/pp2q1p1/2p1p2p/3nP1pP/3P2P1/2PQ1R2/PPB5/R5K1 b - -|f8f3 d3h7 g8f7 c2g6 f7f8 h7h8|1452|m3
00Kbj|8/8/6p1/PR3p2/1P3k2/7P/r5P1/7K w - -|h3h4 f4g3 b5d5 a2a1 d5d1 a1d1|1421|m3
00NHK|r1b2rk1/1p2b1p1/pqn1p1P1/3pP3/1P1P4/P1N1P3/6P1/R2QK2R b KQ -|c6e5 h1h8 g8h8 d1h5 h8g8 h5h7|1675|m3,f,x
00Pr6|r1b2rk1/p4ppp/2p5/6q1/2p3P1/3P1Q1P/PPP5/1K2RR2 b - -|c4d3 f3f7 f8f7 e1e8 f7f8 f1f8|1394|m3,x
00j3i|5rk1/R5p1/5q1p/8/3p4/1P4Q1/P3rPPP/5RK1 w - -|g3g4 f6f2 f1f2 e2e1 f2f1 e1f1|1456|m3,x
00noA|8/1b4p1/p3p1Pr/1p1p4/3N4/2PB4/PP3k1r/1K3R2 b - -|f2e3 f1f3 e3d2 d4b3 d2e1 f3f1|1367|m3
00wUm|5rk1/pR1Q1ppp/4N3/3p1n2/8/7P/q1r2PP1/4R1K1 b - -|c2f2 d7f7 f8f7 b7b8 f7f8 b8f8|1510|m3,x
0156a|2k4r/ppp1q1p1/3b2p1/3Q4/1P2NPn1/P1P3N1/6P1/R1B2RKr w - -|g3h1 h8h1 g1h1 e7h4 h1g1 h4h2|1556|m3,x
01BeL|8/5Q1R/pr5p/6p1/5p1k/q6P/2P2PPK/8 w - -|f7g7 a3g3 f2g3 f4g3 h2g1 b6b1|1680|m3,x
01DhL|1r4k1/2q3p1/p3R2p/b2p4/1rpP3N/6P1/1PQ1RPP1/6K1 b - -|b4b2 e6e8 b8e8 e2e8 g8f7 c2g6|1377|m3
01Gjl|rn2k2N/p1pn3p/8/3b2B1/3p4/N7/PP4PP/4R1K1 b - -|e8f8 g5h6 f8g8 e1e8 d7f8 e8f8|1651|m3
01NPD|8/5p2/6pk/3PQp2/8/p3PP2/6PK/4q3 b - -|a3a2 e5h8 h6g5 f3f4 g5g4 h8h3|1259|m3
01YV3|1r3rk1/p3R2p/3p2pQ/3q4/3b4/3p4/PP3PPP/1RB4K b - -|f8f2 h6h7 g8f8 c1h6 d4g7 h7g7|1572|m3
01dKr|1Q1k3r/5p2/2r1p3/3pP2q/6p1/3B2P1/2P4n/5R1K b - -|c6c8 b8d6 d8e8 d3b5 c8c6 b5c6|1420|m3
005wy|1r6/pp2kpp1/2n1p1n1/3p2PQ/5P2/2PqP3/PP1N4/2KR3R w - -|h5h7 c6b4 c3b4 b8c8 d2c4 c8c4|1983|m3,x
007en|rn3rk1/4pp1p/3p2pB/2q4P/3bP1b1/Pp2Q3/1P2B3/1K1R2NR w - -|e3d4 c5c2 b1a1 a8a3 b2a3 c2a2|1862|m3,x
00dt1|Q7/8/3B4/2p5/Krkn4/8/8/8 w - -|a4a3 d4b5 a3a2 b5c3 a2a1 b4b1|2143|m3,f
00fxc|4r2k/1pQ2p2/p4N1p/5P2/1P6/P1Pn1K2/4r3/6R1 w - -|c7f7 e8e3 f3g4 d3e5 g4h5 e2h2|2225|m3,f
00rw0|r2q3k/5Pb1/2n3Bp/3p2pP/pp1P2Q1/6B1/1PP5/6K1 b - -|g7d4 g4d4 c6d4 g3e5 d8f6 e5f6|1767|m3,f,x
00ueM|2kr4/2pR4/2P1K1P1/8/8/p3n3/8/8 b - -|a3a2 d7d8 c8d8 g6g7 a2a1q g7g8q|1704|m3
00vuv|r3r3/2q1b1pk/p3P1Np/5Qp1/8/3p4/PPp2P2/2R1R1K1 b - -|d3d2 g6f8 h7g8 f5h7 g8f8 h7h8|2058|m3,x
016rF|r4qk1/pppb2p1/1bnp1R2/6N1/8/2NQ2B1/PP4PP/7K b - -|f8f6 d3h7 g8f8 h7h8 f8e7 c3d5|1803|m3
01B5q|r4rk1/1pp1np1p/p4Qp1/3P3P/P2Nq3/8/1B4R1/5B1K b - -|e7d5 f6g7 g8g7 d4f5 g7g8 f5h6|2171|m3,p,x
01FmQ|3r2k1/2B3pp/1Q2Pp2/2b5/P3n3/5N2/2q2PPP/5RK1 w - -|e6e7 c2f2 f1f2 d8d1 f3e1 d1e1|1718|m3,p,x
01Sr1|1r4k1/6pp/4p3/QBR2p2/3q4/B3nP1P/P5P1/6K1 w - -|a5a7 e3g4 g1h1 d4d1 b5f1 d1f1|1707|m3,d
01Vce|2r4r/6b1/8/1b1pPQ1k/2p2P2/4P3/PP1B3q/2K5 b - -|h5h4 d2e1 h2g3 f5g5 h4h3 g5g3|1963|m3,p
01h56|r3n3/2q1b1kp/3p2p1/2n2N2/2B1P3/8/1Pp2B2/1NKR3R b - -|g7h8 h1h7 h8h7 d1h1 e7h4 h1h4|1745|m3,x
01oma|r4q1k/1p4pp/1n2Q1pN/p3P3/Pbp1P3/3p4/1P2B1PP/5RK1 b - -|d3e2 f1f8 a8f8 e6g8 f8g8 h6f7|1939|m3,x
01wET|6k1/1P1B1p2/4p3/3pP1Pp/P4K1P/2r5/1R3QP1/2q5 w - -|f2d2 c1f1 d2f2 f1c4 f2d4 c4d4|1961|m3
00n3G|1k4r1/7p/1p4r1/pPp1qp2/P1Pp1R2/3Q2NP/2P4K/5R2 w - -|f1f3 g6g3 f3g3 e5f4|1151|p
01M89|8/2p5/1p2B3/p7/5r2/P4pN1/1PP4k/1K4R1 w - -|g3e2 f3e2 g1e1 f4f1 b1c1 f1e1|1175|p
04Xuc|5k2/2p2p2/1p6/1P3pQ1/3Np1n1/2P1P1P1/3q1PK1/8 w - -|g5f5 g4e3 g2h3 e3f5|1156|p
04btL|2kr1b1r/1p6/2p1qN2/3pP3/3P3n/1Q5p/1n5K/2RB1R2 b - -|b2c4 d1g4 e6g4 f6g4|1179|p
04jF9|8/p3r3/3kp1Q1/3PN3/8/4q3/1P1R2P1/7K b - -|e3d2 e5c4 d6d5 c4d2|1168|p,f
06DeN|6k1/R4pp1/3pq2p/6r1/1P6/P3PQ1r/3R1PP1/6K1 w - -|f3h3 e6h3 a7a8 g8h7|1116|p
07AwJ|2q5/pp3pk1/6pr/bP2P3/P2P4/4QPP1/6BP/R5K1 w - -|d4d5 a5b6 e3b6 a7b6|1190|p
07CoK|5k1r/1p1n1pp1/p2q1n1p/2pp4/P2P4/5N2/1PPB1PPP/R3Q1K1 b - -|c5c4 d2b4 d6b4 e1b4|1166|p
07eR9|3r2k1/5pp1/pp2p2p/1qr5/4N1R1/1P2PQ2/P3nPPP/R6K b - -|c5d5 e4f6 g8f8 f6d5|1198|p
07lZC|6k1/5p2/8/1B4P1/P5q1/8/5R2/5K2 b - -|g4g5 f2g2 g5g2 f1g2|1177|p
09Hpb|3r1rk1/ppp3pp/2nq4/3P1p2/8/4BP2/P1B2P1P/Q3RK2 b - -|d6d5 c2b3 d5b3 a2b3|1102|p
09lre|8/1pq2k1p/p1p3n1/3p4/P2P2P1/2P1R2P/8/R5K1 b - -|c7f4 a1f1 f4f1 g1f1|1113|p
0ABX8|3r2k1/p3bppp/1p1Pp3/1Q6/1P3P2/8/2q3PP/3RR1K1 b - -|d8d6 b5e8 e7f8 d1d6|959|p,f
0AUSe|1b3rk1/pp3ppp/8/6r1/2R3N1/1P3P2/P4P1P/6RK b - -|g5f5 g4h6 g8h8 h6f5|1177|p
0AhkX|4R3/pp3Qpk/2p4p/4q3/8/6r1/PPP3P1/7K b - -|e5f6 f7g8 h7g6 e8e6|1172|p
00M1q|2r3k1/2r1q1p1/p3p1Q1/1p1p4/nP1P4/2P4R/P4PPP/2R3K1 b - -|e7f6 g6h7 g8f7 h3f3 f6f3 g2f3|1493|p
00ZSd|2R5/5pk1/pb4p1/1p1q4/3P1P1p/P3r2P/1PQ3P1/3R2K1 w - -|g1h1 e3h3 h1g1 b6d4 d1d4 d5d4|1250|p
00ZeT|1Q1k4/4r3/2q4p/2p1pp1P/2Bb4/1P6/P6K/4R3 b - -|d8d7 c4b5 c6b5 b8b5|1280|p
00aG8|1r3k2/p4ppp/2rN4/8/P2P4/8/2P2PPP/3Q2K1 w - -|d6f5 c6b6 g1f1 b6b1 d1b1 b8b1|1637|p
00eWz|4r1k1/p5bp/1q4p1/2pPrp2/1pP2N2/6PP/P4QB1/1R3RK1 w - -|f4e6 e5e6 d5e6 g7d4|1613|p,x
00oXF|3r1rk1/1p3p1p/p1q1b1p1/4P2P/2p2P2/P5R1/2Q1B1P1/3R2K1 b - -|e6f5 c2f5 d8d1 e2d1|1597|p
00tB9|1k1r3r/1bq1b1p1/p2p4/2nBp1P1/4P3/4BP2/1PPQN3/2KR3R w - -|d5b7 c5b3 c1b1 b3d2|1277|p
00yP0|2r1r1k1/7p/1q2pp1Q/p2p3R/3P4/2P4P/P4PP1/6K1 b - -|b6c7 h6f6 c7g7 h5g5 g7g5 f6g5|1472|p
01PBg|5r2/2p2pbk/4p1p1/5n1p/1q3P1P/pP3Q2/P5P1/1BBR3K b - -|f5h4 f3h5 h7g8 h5h4|1348|p
01UyQ|4r3/3NP1kp/2p2Rp1/5p2/8/2rp3P/5PP1/4R1K1 w - -|f6f8 d3d2 e1d1 c3c1 g1h2 c1d1|1614|p
01xVK|2b2rk1/3pbppp/3r4/q7/2p5/6P1/PPQ1PPBP/R1B1K2R w KQ -|c1d2 d6d2 c2d2 e7b4 d2b4 a5b4|1499|p,x
02MA3|1r4k1/p1p3p1/2p5/2Pp4/3P1N1q/3B1Prb/PP1R3Q/1R5K w - -|f4g2 h3g2 d2g2 g3h3 d3f5 h3h2|1659|p
02MOC|r2q2k1/ppp3pp/8/1BQN1r2/8/8/PP1P1P1P/n1B3K1 b - -|d8d5 b5c4 d5c4 c5c4|1463|p
02TFJ|8/p5p1/4p2p/3p1k2/1n3P2/1B3KP1/P6P/8 b - -|b4d3 b3c2 f5f6 c2d3|1251|p
02YTz|1k5b/pp2n1q1/n1pN4/4Pb2/5B2/1BN2Q2/PPP3P1/3rK3 w - -|e1d1 f5g4 d1c1 g4f3|1349|p
00eak|4r1k1/5pp1/5n1p/P5r1/7q/1QP1p1PP/1P3P2/R3RBK1 w - -|g1h2 f6g4 h2g2 g4f2|1935|p
00p93|1k1r1b1r/n1p3p1/p5p1/1pn1P3/P2B2Pq/2P2Q1P/1PB1K3/R6R b - -|c5e6 d4a7 b8a7 a4b5 d8d2 e2d2|1980|p
00x5X|7r/Bp1k1ppp/b7/4P3/1b1N4/8/PP3rPP/R2K3R w - -|d4c2 f2d2 d1c1 h8c8 h1d1 c8c2|2099|p
013Kj|2r2rk1/pp2qp2/4p3/3p2P1/3P4/P1N4Q/1PP5/1R4K1 b - -|e7g5 g1h1 g5g6 b1g1 g8g7 g1g6|1839|p
01Qia|1k4rr/pp3p2/b3p1q1/3p4/6R1/Q6P/PPP2PP1/4R1K1 b - -|g6c2 a3g3 e6e5 g4g8 h8g8 g3g8|1836|p
01RxX|3r3r/2k2ppp/p1n1p3/8/PpR5/3P4/1P2NPPP/4R1K1 b - -|d8d3 e1c1 d3d6 e2d4 d6d4 c4d4|1755|p
01vf9|8/1pp2Rpk/3p3p/1q1Pb3/4P3/3P4/5Q1P/1r3B1K b - -|e5f6 f2f6 b1f1 f6f1|1714|p
02Nig|3Q4/1p6/2p3p1/5r2/p1P2k2/4b3/PP6/7K w - -|d8b8 f4f3 b8h2 f5h5 h2h5 g6h5|1736|p
02XE2|2q3rk/pp2bpp1/n1p4p/5P1Q/1P2NP2/2P5/P6P/6RK b - -|e7f8 e4g5 c8f5 g5f7 f5f7 h5f7|2044|p
02rnR|2r5/3k2p1/p2p4/1pqR2b1/2n1Bp2/P7/1PP1Q1PP/2K4R b - -|c5d5 e2g4 d5e6 e4f5 c8c5 f5e6|1868|p
03FqH|2r2rk1/3p3p/4p1pP/1p1b1q2/3R3Q/6B1/1P3PP1/4R1K1 b - -|g6g5 d4g4 f8f6 g4g5|1722|p
03JVD|r7/6P1/8/8/5p2/5P1p/3RK3/2k5 w - -|e2e1 a8e8 d2e2 h3h2 e2e8 h2h1q|2013|p
03ZZq|7r/1p4k1/p3qp1p/4n1p1/3N2P1/8/PP5Q/K1R5 b - -|e6d7 c1c7 d7c7 d4e6 g7g6 e6c7|1747|p,f,x
03ow6|5r1k/3P2b1/4B2p/2Q5/Kp6/P7/1rP5/8 b - -|b4a3 c5f8 g7f8 d7d8q b2b4 a4a5|1921|p
03rTq|4Q3/2p3pk/1p1r4/pP1Pp3/P3Pp1p/2N2b1q/5PRN/6RK w - -|e8e5 d6g6 e5h5 f3h5|1911|p
001xl|8/4R1k1/p5pp/3B4/5q2/8/5P1P/6K1 b - -|g7f6 e7f7 f6e5 f7f4|1163|s
00AB1|8/7Q/3p1kp1/1p6/2b5/2P4P/5PPK/4q3 b - -|e1c3 h7h8 f6e6 h8c3|1129|s
00ICz|2k2rr1/1p1q3p/1p2p3/1NbpQ3/P1p2P2/6P1/6KP/R4R2 b - -|f8f5 b5a7 c8d8 e5b8 d8e7 b8g8|1181|s
03o4R|8/P2P4/4R3/3r2p1/r2k3p/4pB1P/8/4K3 b - -|d5d7 e6e4 d4c5 e4a4|1149|s
04e2n|5k1r/r4pp1/1qRbp3/p7/Q2P1P2/P2B2P1/3B3P/6K1 b - -|b6b2 c6c8 f8e7 c8h8|952|s
078kF|r7/5ppp/8/1pk5/2b5/5P2/P2R2PP/K1R5 w - -|a1b2 a8a2 b2b1 a2d2|697|s
08y3P|8/1p2kpp1/p5r1/2p1P2p/P1B2K2/2P5/1P1R2P1/8 w - -|g2g3 g6g4 f4e3 g4c4|1168|s
09aCO|r7/p1RR4/1p2r2p/2p3p1/5k2/5P2/PP3PKP/8 b - -|e6e2 d7f7 f4e5 c7e7 e5d4 e7e2|1143|s
0A4K2|r5k1/1p6/p1p1p1bq/1PPp1p2/P2P3r/2N1PB2/4K1P1/2RQ1R2 w - -|e2d2 h4d4 d2e2 d4d1|1157|s,p
0CshS|2rr2k1/p4pp1/4pq2/6p1/1P1N2P1/P2Q2P1/5PK1/R6R b - -|d8d4 d3h7 g8f8 h7h8 f8e7 h8c8|983|s
0Dem9|8/P6R/6p1/4P3/2PK1p2/r4Pk1/7p/8 b - -|g3f3 h7h3 f3g4 h3a3 h2h1q a7a8q|1147|s
0GmhA|4r3/4P1pk/1p4bp/p1p2p2/5K2/1BP5/PP4r1/4RRB1 w - -|b3a4 g2g4 f4f3 g4a4|1178|s
0IE5U|8/2RPk3/6p1/5p1p/1p1K3P/1P4r1/6P1/8 w - -|d4c4 g3c3 c4b4 c3c7 d7d8q e7d8|1142|s
0JFWi|2kr3r/2p5/3p3b/1Q2p2p/4P1qP/3R1nB1/PPP2P2/1K5R b - -|d8d7 b5a6 c8d8 a6a8 d8e7 a8h8|1021|s
0JGVg|8/8/4k2p/4p2P/p3K1P1/P2R1P2/8/1r6 w - -|d3d8 b1e1 e4d3 e1d1 d3c3 d1d8|1190|s
004mT|5Q2/8/1b1kp1p1/5p2/3p4/5qPK/7P/8 b - -|d6c6 f8a8 c6d6 a8f3|1354|s
00coU|6k1/R7/5K2/1r6/5r2/p4N2/8/5R2 w - -|f6e7 f4f7 e7d6 f7a7|1459|s
01243|r7/pp1Qp1B1/8/3kb3/4q3/8/PP3PP1/5K2 b - -|e5d6 d7b7 d5e6 b7e4|1556|s,f
01q52|4r3/pp3ppk/7p/1qpQ3b/5B2/8/PPP2PP1/2K1R3 w - -|e1e8 b5f1 c1d2 f1d1 d2c3 d1d5|1456|s
01qI9|1r6/1n4p1/1P1p1kp1/4p3/4P3/3K1P1P/5BP1/2R5 w - -|d3c4 b8c8 c4b5 c8c1|1362|s
01rGW|6B1/p2R4/5p1p/r5k1/4b3/6P1/P5PK/8 b - -|a5c5 d7g7 g5f5 g8h7 f5e6 h7e4|1425|s
02CX1|6k1/p3b1p1/1p6/7R/2P5/KP4B1/P3rPPP/8 w - -|a3a4 e2a2 a4b5 a2a5 b5c6 a5h5|1452|s
02KwH|r5k1/4r1pR/3pNPP1/8/1pp1P3/p7/2P5/1K6 b - -|e7e6 f6f7 g8f8 h7h8 f8e7 h8a8|1399|s
02MlO|r1b5/1pp4p/p2p2pk/3Pr3/1PP5/4q1P1/PQ1N2P1/R4R1K w - -|d2f3 e5h5 f3h4 e3g3|1389|s,p
02tfs|8/3Q4/6p1/3p1kP1/3qpp1p/1P5P/P4PK1/8 b - -|f5e5 d7g7 e5f5 g7d4|1397|s
02xCt|2R5/8/p7/3n3R/4p2P/1k6/r1p2P2/2K5 w - -|h5d5 a2a1 c1d2 a1d1 d2e3 d1d5|1434|s
036Ga|7r/1p2Rpk1/pP1p2p1/P2P4/2rP4/2p5/2P5/2K2R2 b - -|c4d4 e7f7 g7h6 f1h1 h6g5 h1h8|1646|s
03VxU|7Q/pp3k2/8/3pn1p1/3P4/6PK/PP2q2P/8 w - -|d4e5 g5g4 h3h4 e2h2 h4g4 h2h8|1645|s
044fo|8/2k5/2b1P3/8/P1B2r2/1KP5/1P6/3R4 w - -|c4d5 c6a4 b3a3 a4d1|1276|s
04knM|5nr1/1p3k1p/pr2pp2/3p1P2/3P3P/2P2N1K/1P2R3/4R3 b - -|e6f5 e2e7 f7g6 e1g1 g6h6 g1g8|1259|s
000qP|8/7R/8/5p2/4bk1P/8/2r2K2/6R1 w - -|f2f1 f4f3 f1e1 c2c1 e1d2 c1g1|2087|s
01hL1|3qr1k1/1b3pp1/p2p1b2/1p6/1P2PBQ1/P1pP1P2/B5PP/4R1K1 w - -|g4g3 f6h4 g3g4 h4e1|1795|s
03HYt|3k4/3r4/6R1/4R2p/1p2P2P/pP1bPK2/r4NP1/8 w - -|e5h5 d3e2 f3g3 e2h5|1785|s
03fUR|2r3k1/p2pqpp1/1p6/2r5/5Q2/P2P3R/1P4PP/5R1K b - -|c5g5 f4h4 f7f6 h4h8 g8f7 h8c8|1704|s
03zfX|1rb2rk1/p1q2pnp/2pp1Q2/1p4P1/4P3/1P3NNP/P7/1K1R3R w - -|d1d6 g7e8 d6c6 c7g3|1950|s,f
04Kar|2r3k1/5p1p/1qP1p1p1/3pP3/Pr3P2/R1Q4P/6P1/2R3K1 w - -|c3c5 c8c6 c5b6 c6c1|1856|s,x
05eZx|8/6pk/1pqr2bp/8/2P2Q2/7P/5RPK/5R2 w - -|f2d2 d6f6 f4b8 f6f1|1721|s
08LZy|2k3r1/pp1r1p1p/1qp1p1b1/2P1Q1B1/3P4/bP5P/P3KPP1/R2R4 b - -|b6b4 g5f4 c8d8 e5b8 d8e7 b8g8|1829|s
08a5H|r5k1/pp1q1ppp/5n2/2pp4/3b4/1BNP1Q2/PPP2PPP/R5K1 b - -|a8e8 b3a4 b7b5 a4b5 d7b7 b5e8|1782|s
09IAD|5b1r/5p1p/3kp1p1/8/3P1P2/Q7/PrP3qP/R3K2R b KQ -|d6d5 a3a8 d5d6 a8g2|1759|s
0AOHu|8/6b1/1nq3kp/5p2/1pNp2pP/1PnP2P1/3QNP1K/2B5 b - -|b6d5 c4e5 g7e5 d2h6 g6f7 h6c6|1819|s,x
0ATQO|2R5/8/1p1k4/6p1/3q4/5bP1/2Bp3P/1R3K2 b - -|d2d1q b1d1 f3d1 c8d8 d6e5 d8d4|1727|s,p
0DcV3|5rk1/p1p3p1/1p5p/2N1qn2/6Q1/3P4/PP1B2PP/R6K b - -|e5c5 d2b4 c5f2 b4f8|1918|s
0E5pf|2R1R3/3k2p1/1r3p1p/p2r1P2/1b1P3P/4B3/4K3/8 b - -|b6c6 c8d8 d7c7 d8d5|2006|s
0EyXN|2rqr1k1/Qp3pp1/5np1/P3n3/2P1p3/1N5P/1P2BPP1/R4RK1 w - -|a7b7 c8b8 b7a7 b8b3|1732|s
04rOq|8/6pp/2Rbkp2/8/4pP2/4r2P/3N2P1/6K1 b - -|e6d5 c6d6 d5d6 d2c4 d6e6 c4e3|1181|x,f
05Q61|5rk1/R1Q2pp1/p3p2p/1p6/r3P3/2PR1P2/PKP3qP/8 w - -|c7e7 a4a2 b2a2 g2c2|1141|x
0ElXH|8/R1P3p1/3n2kp/8/2KP4/P1B5/2r5/8 w - -|c4d3 c2c3 d3c3 d6b5 c3b2 b5a7|1175|x,f
0bOJs|5R2/pp1q2pk/2pp3p/8/3pPN2/1P1P4/P1PK4/8 b - -|d7e7 f8h8 h7h8 f4g6 h8g8 g6e7|1184|x,f
0ngpk|6k1/5p1p/p3b1p1/1p1r4/1P4PP/P1K2P2/4B3/5R2 w - -|e2d3 d5d3 c3d3 e6c4|1028|x
1MUJk|6k1/1p5p/4b1p1/p2p1nP1/P2p2Q1/1B1P3P/1P4PK/5r2 w - -|g4e2 f1h1 h2h1 f5g3 h1h2 g3e2|1153|x,f
1NO3S|1k1r2r1/1p4pp/p7/4Np2/5n2/1P5P/P4PP1/2RR2K1 w - -|e5d7 d8d7 d1d7 f4e2 g1h2 e2c1|1185|x,f
1OTAs|5r1k/p1p3pq/4Q1Rp/7P/3P4/4P1PK/8/8 b - -|h7g8 g6h6 g7h6 e6h6 g8h7 h6f8|1167|x
1aPmR|3r2k1/8/4pp1p/p1R1n3/P5pP/6P1/3NKP2/8 w - -|c5a5 d8d2 e2d2 e5c4 d2c3 c4a5|1179|x,f
1aukF|8/5pkp/6p1/8/8/1Pr2N1P/2n2PP1/2R3K1 w - -|f3d4 c2d4 c1c3 d4e2 g1f1 e2c3|1124|x,f
1eE2t|2kr2r1/pp3p1p/7p/2ppP3/8/3P3b/PPPKB3/R6R b - -|g8g3 h1h3 g3h3 e2g4 c8b8 g4h3|1129|x,f
1jKAF|1r6/8/1P2kbR1/4pp2/4p3/2N3P1/5P2/4K3 b - -|b8b6 g6f6 e6f6 c3d5 f6g6 d5b6|1137|x,f
1qggm|r4rk1/p1p2ppp/1p1n3q/8/2p1Rn2/2P2N2/P2B1PPP/R2Q3K w - -|d2f4 d6e4 f4h6 e4f2 h1g1 f2d1|1073|x,f
1s9C3|7k/1p3pbp/3R2p1/8/2r1PB2/5P2/6PP/6K1 b - -|g7d4 d6d4 c4d4 f4e5 h8g8 e5d4|1153|x,f
1saEK|2r2rk1/ppp2p2/3pq3/3Nb3/2P1Q3/1P2P2p/P4PP1/2R2RK1 b - -|e5h2 g1h2 e6e4 d5f6 g8g7 f6e4|1069|x,f
00PUc|3r3k/pp4bp/3Bn1p1/7n/8/8/PP3P1K/R4RN1 w - -|a1d1 d8d6 d1d6 g7e5 h2h1 e5d6|1460|x,f
021Un|rn2r1k1/pp3p2/2pQ2bp/4P3/5Rq1/2PB4/PP4PP/R5K1 b - -|g4d7 d3g6 d7d6 g6f7 g8h8 e5d6|1669|x,f
02HYo|2rr2k1/pp3ppp/2n5/3p4/QP6/P3P3/1q2NPPP/2R2RK1 w - -|e2d4 c6d4 c1c8 d4e2 g1h1 d8c8|1574|x
02JVU|3k4/R7/8/1P2K1p1/1r2B3/2p3PP/8/8 w - -|a7b7 b4e4 e5e4 c3c2|1389|x
02PWu|5r1k/6p1/2p4p/p2p2q1/P2B1n2/1rP1RPQ1/6PP/3R2K1 w - -|e3e5 g5e5 d4e5 f4e2 g1f2 e2g3|1688|x,f
02Yfe|2r5/1p4pp/p3p1k1/n1N5/P7/4P3/1P2K1PP/2R5 w - -|e2d2 c8c5 c1c5 a5b3 d2c3 b3c5|1457|x,f
02o7A|3q2k1/1p4pp/p1p5/3pN1p1/1P1Pn1P1/4P2P/7B/5RK1 b - -|d8b6 f1f8 g8f8 e5d7 f8e7 d7b6|1481|x,f
03Qdr|r6r/1p1kbpp1/6p1/p1pp4/6P1/P2P3P/1PP2PK1/R1B1R3 b - -|h8h4 e1e7 d7e7 c1g5 e7d7 g5h4|1277|x,f
03ctM|6r1/pp2bk1p/4bp2/2p5/5p2/2P2N2/PPB2P1P/1K2R3 b - -|h7h6 e1e6 f7e6 c2b3 c5c4 b3c4|1570|x
04ahy|3r3k/6pp/4Qp2/1Pq5/P7/1P1r1n2/5PPP/R1R3K1 w - -|g1h1 c5c1 a1c1 d3d1|1436|x
04e5c|8/1R1k2pp/3P4/8/8/3q1N1P/6PK/8 b - -|d7d6 b7d7 d6d7 f3e5 d7c8 e5d3|1408|x,f
04pLQ|r2q1k1r/ppp1b1p1/6Bp/3N2N1/2Q2Pb1/8/PP4PP/R1n2K1R b - -|g4e2 c4e2 c1e2 g5e6 f8g8 e6d8|1616|x,f
05WEO|8/4k3/1p3P2/3pP1p1/bP1P2pp/3B4/5KP1/8 b - -|e7e6 d3f5 e6f5 f6f7|1698|x
06Avi|r4rk1/1p1q1pbp/3p4/3NPp2/3Q4/5P2/PP4PP/2KR3R b - -|g7e5 d4e5 d6e5 d5f6 g8g7 f6d7|1423|x,f
06GKA|8/5pk1/1q3np1/p3Q3/6p1/4R2P/7K/8 w - -|h3g4 b6e3 e5e3 f6g4 h2g1 g4e3|1281|x,f
0128O|r4rk1/1q1p2pp/p1b1p3/2p1Q3/8/1B6/PPP2PPP/3RR1K1 b - -|c6g2 d1d7 b7d7 b3e6 g8h8 e6d7|1766|x,f
013U2|r1b2k2/p2pbP2/1pn3pr/1P5p/2B5/P1B3N1/2P3PP/1K2R3 b - -|c6d8 e1e7 f8e7 c3b4 d7d6 b4d6|2199|x
026QC|2r5/R7/1p5p/1kq1pr2/1N1p4/P2P1p2/1PP4P/2K2Q2 b - -|c8c7 a3a4 b5b4 f1e1 c5c3 b2c3|2260|x
02ICM|4k3/8/8/4N3/1pPP4/pK5P/3n2P1/8 w - -|b3c2 b4b3 c2d2 a3a2 d2c3 a2a1q|1776|x
02JQH|rn1b1rk1/6p1/3p4/2pPpp1Q/Np1q3P/1P1B4/P4P2/1K1R2R1 b - -|d4h4 g1g7 g8g7 d1g1 h4g5 g1g5|1797|x
03eJc|3r2k1/p4rb1/5q2/3p1ppQ/1Pp1p2p/P1P1P2P/5PPB/1RR3K1 b - -|g7h8 h2e5 f6e5 h5g5 h8g7 g5d8|1701|x,f
05Vzs|2kr2r1/pp5p/1q2pp2/8/8/1N1n3P/PP2QPP1/R4RK1 w - -|a1d1 g8g2 g1g2 d3f4 g2f3 f4e2|1716|x,f
06TSi|8/6pp/3b1p2/B7/1pP2P2/3K2P1/k6P/8 w - -|d3d4 b4b3 a5c3 d6b4 c3b4 b3b2|1898|x
07e02|2q2r2/3kp3/p1ppn1Q1/N1P3b1/1P6/5p1b/PB2P2P/1R1R3K w - -|e2f3 h3g2 h1g2 e6f4 g2h1 f4g6|2260|x,f
0871Z|1r2r2k/1pN1pQbp/2n3p1/2q1p3/2P5/2B3PB/4PP1P/1R4K1 b - -|e8f8 f7g7 h8g7 c7e6 g7f7 e6c5|1708|x,f
08ODH|5rk1/5pn1/6p1/3P2Q1/3r4/R2p4/P1q2NPP/5RK1 w - -|f2g4 d4g4 g5g4 c2c5 g1h1 c5a3|2125|x,f
08RJX|8/6bk/6p1/7p/2Q3P1/P5nP/1r6/6K1 w - -|g4h5 g7d4 c4d4 g3e2 g1f1 e2d4|1734|x,f
08TEy|2k1r3/1p3p1p/p1p1r3/2P5/8/PQ2B1Pq/4KP1P/3R3R w - -|b3d3 e6e3 f2e3 h3g2 e2e1 g2h1|1773|x
08qdE|6k1/5ppp/p1pb3q/1p6/3P2P1/1BP1n1P1/PP1N1KQ1/R1B1r3 w - -|g2f3 h6h2 f2e1 d6g3 f3g3 h2g3|1789|x
09iy5|5rk1/1pqrbppp/p1p2n2/5R2/3PP3/1P2Q3/PB2N1PP/R6K w - -|a1f1 c7h2 h1h2 f6g4 h2h3 g4e3|1884|x,f
`;
