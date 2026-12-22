var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/@sglkc/kuromoji/src/viterbi/ViterbiNode.js
var require_ViterbiNode = __commonJS({
  "node_modules/@sglkc/kuromoji/src/viterbi/ViterbiNode.js"(exports, module) {
    "use strict";
    function ViterbiNode(node_name, node_cost, start_pos, length, type, left_id, right_id, surface_form) {
      this.name = node_name;
      this.cost = node_cost;
      this.start_pos = start_pos;
      this.length = length;
      this.left_id = left_id;
      this.right_id = right_id;
      this.prev = null;
      this.surface_form = surface_form;
      if (type === "BOS") {
        this.shortest_cost = 0;
      } else {
        this.shortest_cost = Number.MAX_VALUE;
      }
      this.type = type;
    }
    module.exports = ViterbiNode;
  }
});

// node_modules/@sglkc/kuromoji/src/viterbi/ViterbiLattice.js
var require_ViterbiLattice = __commonJS({
  "node_modules/@sglkc/kuromoji/src/viterbi/ViterbiLattice.js"(exports, module) {
    "use strict";
    var ViterbiNode = require_ViterbiNode();
    function ViterbiLattice() {
      this.nodes_end_at = [];
      this.nodes_end_at[0] = [new ViterbiNode(-1, 0, 0, 0, "BOS", 0, 0, "")];
      this.eos_pos = 1;
    }
    ViterbiLattice.prototype.append = function(node) {
      var last_pos = node.start_pos + node.length - 1;
      if (this.eos_pos < last_pos) {
        this.eos_pos = last_pos;
      }
      var prev_nodes = this.nodes_end_at[last_pos];
      if (prev_nodes == null) {
        prev_nodes = [];
      }
      prev_nodes.push(node);
      this.nodes_end_at[last_pos] = prev_nodes;
    };
    ViterbiLattice.prototype.appendEos = function() {
      var last_index = this.nodes_end_at.length;
      this.eos_pos++;
      this.nodes_end_at[last_index] = [new ViterbiNode(-1, 0, this.eos_pos, 0, "EOS", 0, 0, "")];
    };
    module.exports = ViterbiLattice;
  }
});

// node_modules/@sglkc/kuromoji/src/util/SurrogateAwareString.js
var require_SurrogateAwareString = __commonJS({
  "node_modules/@sglkc/kuromoji/src/util/SurrogateAwareString.js"(exports, module) {
    "use strict";
    function SurrogateAwareString(str) {
      this.str = str;
      this.index_mapping = [];
      for (var pos = 0; pos < str.length; pos++) {
        var ch = str.charAt(pos);
        this.index_mapping.push(pos);
        if (SurrogateAwareString.isSurrogatePair(ch)) {
          pos++;
        }
      }
      this.length = this.index_mapping.length;
    }
    SurrogateAwareString.prototype.slice = function(index) {
      if (this.index_mapping.length <= index) {
        return "";
      }
      var surrogate_aware_index = this.index_mapping[index];
      return this.str.slice(surrogate_aware_index);
    };
    SurrogateAwareString.prototype.charAt = function(index) {
      if (this.str.length <= index) {
        return "";
      }
      var surrogate_aware_start_index = this.index_mapping[index];
      var surrogate_aware_end_index = this.index_mapping[index + 1];
      if (surrogate_aware_end_index == null) {
        return this.str.slice(surrogate_aware_start_index);
      }
      return this.str.slice(surrogate_aware_start_index, surrogate_aware_end_index);
    };
    SurrogateAwareString.prototype.charCodeAt = function(index) {
      if (this.index_mapping.length <= index) {
        return NaN;
      }
      var surrogate_aware_index = this.index_mapping[index];
      var upper = this.str.charCodeAt(surrogate_aware_index);
      var lower;
      if (upper >= 55296 && upper <= 56319 && surrogate_aware_index < this.str.length) {
        lower = this.str.charCodeAt(surrogate_aware_index + 1);
        if (lower >= 56320 && lower <= 57343) {
          return (upper - 55296) * 1024 + lower - 56320 + 65536;
        }
      }
      return upper;
    };
    SurrogateAwareString.prototype.toString = function() {
      return this.str;
    };
    SurrogateAwareString.isSurrogatePair = function(ch) {
      var utf16_code = ch.charCodeAt(0);
      if (utf16_code >= 55296 && utf16_code <= 56319) {
        return true;
      } else {
        return false;
      }
    };
    module.exports = SurrogateAwareString;
  }
});

// node_modules/@sglkc/kuromoji/src/viterbi/ViterbiBuilder.js
var require_ViterbiBuilder = __commonJS({
  "node_modules/@sglkc/kuromoji/src/viterbi/ViterbiBuilder.js"(exports, module) {
    "use strict";
    var ViterbiNode = require_ViterbiNode();
    var ViterbiLattice = require_ViterbiLattice();
    var SurrogateAwareString = require_SurrogateAwareString();
    function ViterbiBuilder(dic) {
      this.trie = dic.trie;
      this.token_info_dictionary = dic.token_info_dictionary;
      this.unknown_dictionary = dic.unknown_dictionary;
    }
    ViterbiBuilder.prototype.build = function(sentence_str) {
      var lattice = new ViterbiLattice();
      var sentence = new SurrogateAwareString(sentence_str);
      var key, trie_id, left_id, right_id, word_cost;
      for (var pos = 0; pos < sentence.length; pos++) {
        var tail = sentence.slice(pos);
        var vocabulary = this.trie.commonPrefixSearch(tail);
        for (var n = 0; n < vocabulary.length; n++) {
          trie_id = vocabulary[n].v;
          key = vocabulary[n].k;
          var token_info_ids = this.token_info_dictionary.target_map[trie_id];
          for (var i2 = 0; i2 < token_info_ids.length; i2++) {
            var token_info_id = parseInt(token_info_ids[i2]);
            left_id = this.token_info_dictionary.dictionary.getShort(token_info_id);
            right_id = this.token_info_dictionary.dictionary.getShort(token_info_id + 2);
            word_cost = this.token_info_dictionary.dictionary.getShort(token_info_id + 4);
            lattice.append(new ViterbiNode(token_info_id, word_cost, pos + 1, key.length, "KNOWN", left_id, right_id, key));
          }
        }
        var surrogate_aware_tail = new SurrogateAwareString(tail);
        var head_char = new SurrogateAwareString(surrogate_aware_tail.charAt(0));
        var head_char_class = this.unknown_dictionary.lookup(head_char.toString());
        if (vocabulary == null || vocabulary.length === 0 || head_char_class.is_always_invoke === 1) {
          key = head_char;
          if (head_char_class.is_grouping === 1 && 1 < surrogate_aware_tail.length) {
            for (var k = 1; k < surrogate_aware_tail.length; k++) {
              var next_char = surrogate_aware_tail.charAt(k);
              var next_char_class = this.unknown_dictionary.lookup(next_char);
              if (head_char_class.class_name !== next_char_class.class_name) {
                break;
              }
              key += next_char;
            }
          }
          var unk_ids = this.unknown_dictionary.target_map[head_char_class.class_id];
          for (var j = 0; j < unk_ids.length; j++) {
            var unk_id = parseInt(unk_ids[j]);
            left_id = this.unknown_dictionary.dictionary.getShort(unk_id);
            right_id = this.unknown_dictionary.dictionary.getShort(unk_id + 2);
            word_cost = this.unknown_dictionary.dictionary.getShort(unk_id + 4);
            lattice.append(new ViterbiNode(unk_id, word_cost, pos + 1, key.length, "UNKNOWN", left_id, right_id, key.toString()));
          }
        }
      }
      lattice.appendEos();
      return lattice;
    };
    module.exports = ViterbiBuilder;
  }
});

// node_modules/@sglkc/kuromoji/src/viterbi/ViterbiSearcher.js
var require_ViterbiSearcher = __commonJS({
  "node_modules/@sglkc/kuromoji/src/viterbi/ViterbiSearcher.js"(exports, module) {
    "use strict";
    function ViterbiSearcher(connection_costs) {
      this.connection_costs = connection_costs;
    }
    ViterbiSearcher.prototype.search = function(lattice) {
      lattice = this.forward(lattice);
      return this.backward(lattice);
    };
    ViterbiSearcher.prototype.forward = function(lattice) {
      var i2, j, k;
      for (i2 = 1; i2 <= lattice.eos_pos; i2++) {
        var nodes = lattice.nodes_end_at[i2];
        if (nodes == null) {
          continue;
        }
        for (j = 0; j < nodes.length; j++) {
          var node = nodes[j];
          var cost = Number.MAX_VALUE;
          var shortest_prev_node;
          var prev_nodes = lattice.nodes_end_at[node.start_pos - 1];
          if (prev_nodes == null) {
            continue;
          }
          for (k = 0; k < prev_nodes.length; k++) {
            var prev_node = prev_nodes[k];
            var edge_cost;
            if (node.left_id == null || prev_node.right_id == null) {
              console.log("Left or right is null");
              edge_cost = 0;
            } else {
              edge_cost = this.connection_costs.get(prev_node.right_id, node.left_id);
            }
            var _cost = prev_node.shortest_cost + edge_cost + node.cost;
            if (_cost < cost) {
              shortest_prev_node = prev_node;
              cost = _cost;
            }
          }
          node.prev = shortest_prev_node;
          node.shortest_cost = cost;
        }
      }
      return lattice;
    };
    ViterbiSearcher.prototype.backward = function(lattice) {
      var shortest_path = [];
      var eos = lattice.nodes_end_at[lattice.nodes_end_at.length - 1][0];
      var node_back = eos.prev;
      if (node_back == null) {
        return [];
      }
      while (node_back.type !== "BOS") {
        shortest_path.push(node_back);
        if (node_back.prev == null) {
          return [];
        }
        node_back = node_back.prev;
      }
      return shortest_path.reverse();
    };
    module.exports = ViterbiSearcher;
  }
});

// node_modules/@sglkc/kuromoji/src/util/IpadicFormatter.js
var require_IpadicFormatter = __commonJS({
  "node_modules/@sglkc/kuromoji/src/util/IpadicFormatter.js"(exports, module) {
    "use strict";
    function IpadicFormatter() {
    }
    IpadicFormatter.prototype.formatEntry = function(word_id, position, type, features) {
      var token = {};
      token.word_id = word_id;
      token.word_type = type;
      token.word_position = position;
      token.surface_form = features[0];
      token.pos = features[1];
      token.pos_detail_1 = features[2];
      token.pos_detail_2 = features[3];
      token.pos_detail_3 = features[4];
      token.conjugated_type = features[5];
      token.conjugated_form = features[6];
      token.basic_form = features[7];
      token.reading = features[8];
      token.pronunciation = features[9];
      return token;
    };
    IpadicFormatter.prototype.formatUnknownEntry = function(word_id, position, type, features, surface_form) {
      var token = {};
      token.word_id = word_id;
      token.word_type = type;
      token.word_position = position;
      token.surface_form = surface_form;
      token.pos = features[1];
      token.pos_detail_1 = features[2];
      token.pos_detail_2 = features[3];
      token.pos_detail_3 = features[4];
      token.conjugated_type = features[5];
      token.conjugated_form = features[6];
      token.basic_form = features[7];
      return token;
    };
    module.exports = IpadicFormatter;
  }
});

// node_modules/@sglkc/kuromoji/src/Tokenizer.js
var require_Tokenizer = __commonJS({
  "node_modules/@sglkc/kuromoji/src/Tokenizer.js"(exports, module) {
    "use strict";
    var ViterbiBuilder = require_ViterbiBuilder();
    var ViterbiSearcher = require_ViterbiSearcher();
    var IpadicFormatter = require_IpadicFormatter();
    var PUNCTUATION = /、|。/;
    function Tokenizer(dic) {
      this.token_info_dictionary = dic.token_info_dictionary;
      this.unknown_dictionary = dic.unknown_dictionary;
      this.viterbi_builder = new ViterbiBuilder(dic);
      this.viterbi_searcher = new ViterbiSearcher(dic.connection_costs);
      this.formatter = new IpadicFormatter();
    }
    Tokenizer.splitByPunctuation = function(input) {
      var sentences = [];
      var tail = input;
      while (true) {
        if (tail === "") {
          break;
        }
        var index = tail.search(PUNCTUATION);
        if (index < 0) {
          sentences.push(tail);
          break;
        }
        sentences.push(tail.substring(0, index + 1));
        tail = tail.substring(index + 1);
      }
      return sentences;
    };
    Tokenizer.prototype.tokenize = function(text) {
      var sentences = Tokenizer.splitByPunctuation(text);
      var tokens = [];
      for (var i2 = 0; i2 < sentences.length; i2++) {
        var sentence = sentences[i2];
        this.tokenizeForSentence(sentence, tokens);
      }
      return tokens;
    };
    Tokenizer.prototype.tokenizeForSentence = function(sentence, tokens) {
      if (tokens == null) {
        tokens = [];
      }
      var lattice = this.getLattice(sentence);
      var best_path = this.viterbi_searcher.search(lattice);
      var last_pos = 0;
      if (tokens.length > 0) {
        last_pos = tokens[tokens.length - 1].word_position;
      }
      for (var j = 0; j < best_path.length; j++) {
        var node = best_path[j];
        var token, features, features_line;
        if (node.type === "KNOWN") {
          features_line = this.token_info_dictionary.getFeatures(node.name);
          if (features_line == null) {
            features = [];
          } else {
            features = features_line.split(",");
          }
          token = this.formatter.formatEntry(node.name, last_pos + node.start_pos, node.type, features);
        } else if (node.type === "UNKNOWN") {
          features_line = this.unknown_dictionary.getFeatures(node.name);
          if (features_line == null) {
            features = [];
          } else {
            features = features_line.split(",");
          }
          token = this.formatter.formatUnknownEntry(node.name, last_pos + node.start_pos, node.type, features, node.surface_form);
        } else {
          token = this.formatter.formatEntry(node.name, last_pos + node.start_pos, node.type, []);
        }
        tokens.push(token);
      }
      return tokens;
    };
    Tokenizer.prototype.getLattice = function(text) {
      return this.viterbi_builder.build(text);
    };
    module.exports = Tokenizer;
  }
});

// node_modules/fflate/lib/browser.cjs
var require_browser = __commonJS({
  "node_modules/fflate/lib/browser.cjs"(exports) {
    "use strict";
    exports.deflate = deflate;
    exports.deflateSync = deflateSync;
    exports.inflate = inflate;
    exports.inflateSync = inflateSync2;
    exports.gzip = gzip;
    exports.compress = gzip;
    exports.gzipSync = gzipSync;
    exports.compressSync = gzipSync;
    exports.gunzip = gunzip;
    exports.gunzipSync = gunzipSync;
    exports.zlib = zlib;
    exports.zlibSync = zlibSync;
    exports.unzlib = unzlib;
    exports.unzlibSync = unzlibSync;
    exports.gzip = gzip;
    exports.compress = gzip;
    exports.decompress = decompress;
    exports.decompressSync = decompressSync;
    exports.strToU8 = strToU8;
    exports.strFromU8 = strFromU82;
    exports.zip = zip;
    exports.zipSync = zipSync;
    exports.unzip = unzip;
    exports.unzipSync = unzipSync2;
    var ch2 = {};
    var node_worker_1 = {};
    node_worker_1["default"] = (function(c, id, msg, cb) {
      var w = new Worker(ch2[id] || (ch2[id] = URL.createObjectURL(new Blob([
        c + ';addEventListener("error",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})'
      ], { type: "text/javascript" }))));
      w.onmessage = function(e) {
        var d = e.data, ed = d.$e$;
        if (ed) {
          var err3 = new Error(ed[0]);
          err3["code"] = ed[1];
          err3.stack = ed[2];
          cb(err3, null);
        } else
          cb(null, d);
      };
      w.postMessage(msg);
      return w;
    });
    var u82 = Uint8Array;
    var u162 = Uint16Array;
    var i322 = Int32Array;
    var fleb2 = new u82([
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      1,
      2,
      2,
      2,
      2,
      3,
      3,
      3,
      3,
      4,
      4,
      4,
      4,
      5,
      5,
      5,
      5,
      0,
      /* unused */
      0,
      0,
      /* impossible */
      0
    ]);
    var fdeb2 = new u82([
      0,
      0,
      0,
      0,
      1,
      1,
      2,
      2,
      3,
      3,
      4,
      4,
      5,
      5,
      6,
      6,
      7,
      7,
      8,
      8,
      9,
      9,
      10,
      10,
      11,
      11,
      12,
      12,
      13,
      13,
      /* unused */
      0,
      0
    ]);
    var clim2 = new u82([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
    var freb2 = function(eb, start) {
      var b = new u162(31);
      for (var i3 = 0; i3 < 31; ++i3) {
        b[i3] = start += 1 << eb[i3 - 1];
      }
      var r = new i322(b[30]);
      for (var i3 = 1; i3 < 30; ++i3) {
        for (var j = b[i3]; j < b[i3 + 1]; ++j) {
          r[j] = j - b[i3] << 5 | i3;
        }
      }
      return { b, r };
    };
    var _a2 = freb2(fleb2, 2);
    var fl2 = _a2.b;
    var revfl2 = _a2.r;
    fl2[28] = 258, revfl2[258] = 28;
    var _b2 = freb2(fdeb2, 0);
    var fd2 = _b2.b;
    var revfd2 = _b2.r;
    var rev2 = new u162(32768);
    for (i2 = 0; i2 < 32768; ++i2) {
      x2 = (i2 & 43690) >> 1 | (i2 & 21845) << 1;
      x2 = (x2 & 52428) >> 2 | (x2 & 13107) << 2;
      x2 = (x2 & 61680) >> 4 | (x2 & 3855) << 4;
      rev2[i2] = ((x2 & 65280) >> 8 | (x2 & 255) << 8) >> 1;
    }
    var x2;
    var i2;
    var hMap2 = (function(cd, mb, r) {
      var s = cd.length;
      var i3 = 0;
      var l = new u162(mb);
      for (; i3 < s; ++i3) {
        if (cd[i3])
          ++l[cd[i3] - 1];
      }
      var le = new u162(mb);
      for (i3 = 1; i3 < mb; ++i3) {
        le[i3] = le[i3 - 1] + l[i3 - 1] << 1;
      }
      var co;
      if (r) {
        co = new u162(1 << mb);
        var rvb = 15 - mb;
        for (i3 = 0; i3 < s; ++i3) {
          if (cd[i3]) {
            var sv = i3 << 4 | cd[i3];
            var r_1 = mb - cd[i3];
            var v = le[cd[i3] - 1]++ << r_1;
            for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
              co[rev2[v] >> rvb] = sv;
            }
          }
        }
      } else {
        co = new u162(s);
        for (i3 = 0; i3 < s; ++i3) {
          if (cd[i3]) {
            co[i3] = rev2[le[cd[i3] - 1]++] >> 15 - cd[i3];
          }
        }
      }
      return co;
    });
    var flt2 = new u82(288);
    for (i2 = 0; i2 < 144; ++i2)
      flt2[i2] = 8;
    var i2;
    for (i2 = 144; i2 < 256; ++i2)
      flt2[i2] = 9;
    var i2;
    for (i2 = 256; i2 < 280; ++i2)
      flt2[i2] = 7;
    var i2;
    for (i2 = 280; i2 < 288; ++i2)
      flt2[i2] = 8;
    var i2;
    var fdt2 = new u82(32);
    for (i2 = 0; i2 < 32; ++i2)
      fdt2[i2] = 5;
    var i2;
    var flm = /* @__PURE__ */ hMap2(flt2, 9, 0);
    var flrm2 = /* @__PURE__ */ hMap2(flt2, 9, 1);
    var fdm = /* @__PURE__ */ hMap2(fdt2, 5, 0);
    var fdrm2 = /* @__PURE__ */ hMap2(fdt2, 5, 1);
    var max2 = function(a) {
      var m = a[0];
      for (var i3 = 1; i3 < a.length; ++i3) {
        if (a[i3] > m)
          m = a[i3];
      }
      return m;
    };
    var bits2 = function(d, p2, m) {
      var o = p2 / 8 | 0;
      return (d[o] | d[o + 1] << 8) >> (p2 & 7) & m;
    };
    var bits162 = function(d, p2) {
      var o = p2 / 8 | 0;
      return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p2 & 7);
    };
    var shft2 = function(p2) {
      return (p2 + 7) / 8 | 0;
    };
    var slc2 = function(v, s, e) {
      if (s == null || s < 0)
        s = 0;
      if (e == null || e > v.length)
        e = v.length;
      return new u82(v.subarray(s, e));
    };
    exports.FlateErrorCode = {
      UnexpectedEOF: 0,
      InvalidBlockType: 1,
      InvalidLengthLiteral: 2,
      InvalidDistance: 3,
      StreamFinished: 4,
      NoStreamHandler: 5,
      InvalidHeader: 6,
      NoCallback: 7,
      InvalidUTF8: 8,
      InvalidExtraField: 9,
      InvalidDate: 10,
      FilenameTooLong: 11,
      StreamFinishing: 12,
      InvalidZipData: 13,
      UnknownCompressionMethod: 14,
      CommentTooLong: 15
    };
    var ec2 = [
      "unexpected EOF",
      "invalid block type",
      "invalid length/literal",
      "invalid distance",
      "stream finished",
      "no stream handler",
      ,
      // determined by compression function
      "no callback",
      "invalid UTF-8 data",
      "invalid extra field",
      "date not in range 1980-2099",
      "filename too long",
      "stream finishing",
      "invalid zip data",
      // determined by unknown compression method
      "comment too long"
    ];
    var err2 = function(ind, msg, nt) {
      var e = new Error(msg || ec2[ind]);
      e.code = ind;
      if (Error.captureStackTrace)
        Error.captureStackTrace(e, err2);
      if (!nt)
        throw e;
      return e;
    };
    var inflt2 = function(dat, st, buf, dict) {
      var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
      var noBuf = !buf, fst = st.i;
      var resize = noBuf || fst != 2;
      var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
      if (!sl || final && !lm)
        return noBuf ? new u82(0) : buf.subarray(0, st.b || 0);
      if (noBuf)
        buf = new u82(sl * 3);
      var cbuf = function(l2) {
        var bl = buf.length;
        if (l2 > bl) {
          var nbuf = new u82(Math.max(bl * 2, l2));
          nbuf.set(buf);
          buf = nbuf;
        }
      };
      do {
        if (!lm) {
          final = bits2(dat, pos, 1);
          var type = bits2(dat, pos + 1, 3);
          pos += 3;
          if (!type) {
            var s = shft2(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
            if (t > sl) {
              if (fst)
                err2(0);
              break;
            }
            if (resize)
              cbuf(bt + l);
            buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
            st.b = bt += l, st.p = pos = t * 8, st.f = final;
            continue;
          } else if (type == 1)
            lm = flrm2, dm = fdrm2, lbt = 9, dbt = 5;
          else if (type == 2) {
            var hLit = bits2(dat, pos, 31) + 257, hcLen = bits2(dat, pos + 10, 15) + 4;
            var tl = hLit + bits2(dat, pos + 5, 31) + 1;
            pos += 14;
            var ldt = new u82(tl);
            var clt = new u82(19);
            for (var i3 = 0; i3 < hcLen; ++i3) {
              clt[clim2[i3]] = bits2(dat, pos + i3 * 3, 7);
            }
            pos += hcLen * 3;
            var clb = max2(clt), clbmsk = (1 << clb) - 1;
            var clm = hMap2(clt, clb, 1);
            for (var i3 = 0; i3 < tl; ) {
              var r = clm[bits2(dat, pos, clbmsk)];
              pos += r & 15;
              var s = r >> 4;
              if (s < 16) {
                ldt[i3++] = s;
              } else {
                var c = 0, n = 0;
                if (s == 16)
                  n = 3 + bits2(dat, pos, 3), pos += 2, c = ldt[i3 - 1];
                else if (s == 17)
                  n = 3 + bits2(dat, pos, 7), pos += 3;
                else if (s == 18)
                  n = 11 + bits2(dat, pos, 127), pos += 7;
                while (n--)
                  ldt[i3++] = c;
              }
            }
            var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
            lbt = max2(lt);
            dbt = max2(dt);
            lm = hMap2(lt, lbt, 1);
            dm = hMap2(dt, dbt, 1);
          } else
            err2(1);
          if (pos > tbts) {
            if (fst)
              err2(0);
            break;
          }
        }
        if (resize)
          cbuf(bt + 131072);
        var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
        var lpos = pos;
        for (; ; lpos = pos) {
          var c = lm[bits162(dat, pos) & lms], sym = c >> 4;
          pos += c & 15;
          if (pos > tbts) {
            if (fst)
              err2(0);
            break;
          }
          if (!c)
            err2(2);
          if (sym < 256)
            buf[bt++] = sym;
          else if (sym == 256) {
            lpos = pos, lm = null;
            break;
          } else {
            var add = sym - 254;
            if (sym > 264) {
              var i3 = sym - 257, b = fleb2[i3];
              add = bits2(dat, pos, (1 << b) - 1) + fl2[i3];
              pos += b;
            }
            var d = dm[bits162(dat, pos) & dms], dsym = d >> 4;
            if (!d)
              err2(3);
            pos += d & 15;
            var dt = fd2[dsym];
            if (dsym > 3) {
              var b = fdeb2[dsym];
              dt += bits162(dat, pos) & (1 << b) - 1, pos += b;
            }
            if (pos > tbts) {
              if (fst)
                err2(0);
              break;
            }
            if (resize)
              cbuf(bt + 131072);
            var end = bt + add;
            if (bt < dt) {
              var shift = dl - dt, dend = Math.min(dt, end);
              if (shift + bt < 0)
                err2(3);
              for (; bt < dend; ++bt)
                buf[bt] = dict[shift + bt];
            }
            for (; bt < end; ++bt)
              buf[bt] = buf[bt - dt];
          }
        }
        st.l = lm, st.p = lpos, st.b = bt, st.f = final;
        if (lm)
          final = 1, st.m = lbt, st.d = dm, st.n = dbt;
      } while (!final && (resize || bt < buf.length));
      return bt != buf.length && noBuf ? slc2(buf, 0, bt) : buf.subarray(0, bt);
    };
    var wbits = function(d, p2, v) {
      v <<= p2 & 7;
      var o = p2 / 8 | 0;
      d[o] |= v;
      d[o + 1] |= v >> 8;
    };
    var wbits16 = function(d, p2, v) {
      v <<= p2 & 7;
      var o = p2 / 8 | 0;
      d[o] |= v;
      d[o + 1] |= v >> 8;
      d[o + 2] |= v >> 16;
    };
    var hTree = function(d, mb) {
      var t = [];
      for (var i3 = 0; i3 < d.length; ++i3) {
        if (d[i3])
          t.push({ s: i3, f: d[i3] });
      }
      var s = t.length;
      var t2 = t.slice();
      if (s <= 1) {
        var c = s && t[0].s;
        var v = new u82(c + 1);
        v[c] = 1;
        return { t: v, l: 1 };
      }
      t.sort(function(a, b) {
        return a.f - b.f;
      });
      t.push({ s: -1, f: 25001 });
      var l = t[0], r = t[1], i0 = 0, i1 = 1, i22 = 2;
      t[0] = { s: -1, f: l.f + r.f, l, r };
      while (i1 != s - 1) {
        l = t[t[i0].f < t[i22].f ? i0++ : i22++];
        r = t[i0 != i1 && t[i0].f < t[i22].f ? i0++ : i22++];
        t[i1++] = { s: -1, f: l.f + r.f, l, r };
      }
      var maxSym = t2[0].s;
      for (var i3 = 1; i3 < s; ++i3) {
        if (t2[i3].s > maxSym)
          maxSym = t2[i3].s;
      }
      var tr = new u162(maxSym + 1);
      var mbt = ln(t[i1 - 1], tr, 0);
      if (mbt > mb) {
        var i3 = 0, dt = 0;
        var lft = mbt - mb, cst = 1 << lft;
        t2.sort(function(a, b) {
          return tr[b.s] - tr[a.s] || a.f - b.f;
        });
        for (; i3 < s; ++i3) {
          var i2_1 = t2[i3].s;
          if (tr[i2_1] > mb) {
            dt += cst - (1 << mbt - tr[i2_1]);
            tr[i2_1] = mb;
          } else
            break;
        }
        dt >>= lft;
        while (dt > 0) {
          var i2_2 = t2[i3].s;
          if (tr[i2_2] < mb)
            dt -= 1 << mb - tr[i2_2]++ - 1;
          else
            ++i3;
        }
        for (; i3 >= 0 && dt; --i3) {
          var i2_3 = t2[i3].s;
          if (tr[i2_3] == mb) {
            --tr[i2_3];
            ++dt;
          }
        }
        mbt = mb;
      }
      return { t: new u82(tr), l: mbt };
    };
    var ln = function(n, l, d) {
      return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
    };
    var lc = function(c) {
      var s = c.length;
      while (s && !c[--s])
        ;
      var cl = new u162(++s);
      var cli = 0, cln = c[0], cls = 1;
      var w = function(v) {
        cl[cli++] = v;
      };
      for (var i3 = 1; i3 <= s; ++i3) {
        if (c[i3] == cln && i3 != s)
          ++cls;
        else {
          if (!cln && cls > 2) {
            for (; cls > 138; cls -= 138)
              w(32754);
            if (cls > 2) {
              w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
              cls = 0;
            }
          } else if (cls > 3) {
            w(cln), --cls;
            for (; cls > 6; cls -= 6)
              w(8304);
            if (cls > 2)
              w(cls - 3 << 5 | 8208), cls = 0;
          }
          while (cls--)
            w(cln);
          cls = 1;
          cln = c[i3];
        }
      }
      return { c: cl.subarray(0, cli), n: s };
    };
    var clen = function(cf, cl) {
      var l = 0;
      for (var i3 = 0; i3 < cl.length; ++i3)
        l += cf[i3] * cl[i3];
      return l;
    };
    var wfblk = function(out, pos, dat) {
      var s = dat.length;
      var o = shft2(pos + 2);
      out[o] = s;
      out[o + 1] = s >> 8;
      out[o + 2] = out[o] ^ 255;
      out[o + 3] = out[o + 1] ^ 255;
      for (var i3 = 0; i3 < s; ++i3)
        out[o + i3 + 4] = dat[i3];
      return (o + 4 + s) * 8;
    };
    var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p2) {
      wbits(out, p2++, final);
      ++lf[256];
      var _a3 = hTree(lf, 15), dlt = _a3.t, mlb = _a3.l;
      var _b3 = hTree(df, 15), ddt = _b3.t, mdb = _b3.l;
      var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
      var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
      var lcfreq = new u162(19);
      for (var i3 = 0; i3 < lclt.length; ++i3)
        ++lcfreq[lclt[i3] & 31];
      for (var i3 = 0; i3 < lcdt.length; ++i3)
        ++lcfreq[lcdt[i3] & 31];
      var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
      var nlcc = 19;
      for (; nlcc > 4 && !lct[clim2[nlcc - 1]]; --nlcc)
        ;
      var flen = bl + 5 << 3;
      var ftlen = clen(lf, flt2) + clen(df, fdt2) + eb;
      var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
      if (bs >= 0 && flen <= ftlen && flen <= dtlen)
        return wfblk(out, p2, dat.subarray(bs, bs + bl));
      var lm, ll, dm, dl;
      wbits(out, p2, 1 + (dtlen < ftlen)), p2 += 2;
      if (dtlen < ftlen) {
        lm = hMap2(dlt, mlb, 0), ll = dlt, dm = hMap2(ddt, mdb, 0), dl = ddt;
        var llm = hMap2(lct, mlcb, 0);
        wbits(out, p2, nlc - 257);
        wbits(out, p2 + 5, ndc - 1);
        wbits(out, p2 + 10, nlcc - 4);
        p2 += 14;
        for (var i3 = 0; i3 < nlcc; ++i3)
          wbits(out, p2 + 3 * i3, lct[clim2[i3]]);
        p2 += 3 * nlcc;
        var lcts = [lclt, lcdt];
        for (var it = 0; it < 2; ++it) {
          var clct = lcts[it];
          for (var i3 = 0; i3 < clct.length; ++i3) {
            var len = clct[i3] & 31;
            wbits(out, p2, llm[len]), p2 += lct[len];
            if (len > 15)
              wbits(out, p2, clct[i3] >> 5 & 127), p2 += clct[i3] >> 12;
          }
        }
      } else {
        lm = flm, ll = flt2, dm = fdm, dl = fdt2;
      }
      for (var i3 = 0; i3 < li; ++i3) {
        var sym = syms[i3];
        if (sym > 255) {
          var len = sym >> 18 & 31;
          wbits16(out, p2, lm[len + 257]), p2 += ll[len + 257];
          if (len > 7)
            wbits(out, p2, sym >> 23 & 31), p2 += fleb2[len];
          var dst = sym & 31;
          wbits16(out, p2, dm[dst]), p2 += dl[dst];
          if (dst > 3)
            wbits16(out, p2, sym >> 5 & 8191), p2 += fdeb2[dst];
        } else {
          wbits16(out, p2, lm[sym]), p2 += ll[sym];
        }
      }
      wbits16(out, p2, lm[256]);
      return p2 + ll[256];
    };
    var deo = /* @__PURE__ */ new i322([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
    var et2 = /* @__PURE__ */ new u82(0);
    var dflt = function(dat, lvl, plvl, pre, post, st) {
      var s = st.z == null ? dat.length : st.z;
      var o = new u82(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
      var w = o.subarray(pre, o.length - post);
      var lst = st.l;
      var pos = (st.r || 0) & 7, wi = st.w || 0;
      if (lvl) {
        if (pos)
          w[0] = st.r >> 3;
        var opt = deo[lvl - 1];
        var n = opt >> 13, c = opt & 8191;
        var msk_1 = (1 << plvl) - 1;
        var prev = st.p || new u162(32768), head = st.h || new u162(msk_1 + 1);
        var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
        var hsh = function(i4) {
          return (dat[i4] ^ dat[i4 + 1] << bs1_1 ^ dat[i4 + 2] << bs2_1) & msk_1;
        };
        var syms = new i322(25e3);
        var lf = new u162(288), df = new u162(32);
        var lc_1 = 0, eb = 0, i3 = st.i || 0, li = 0, bs = wi;
        for (; i3 + 2 < s; ++i3) {
          var hv = hsh(i3);
          var imod = i3 & 32767, pimod = head[hv];
          prev[imod] = pimod;
          head[hv] = imod;
          if (wi <= i3) {
            var rem = s - i3;
            if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
              pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i3 - bs, pos);
              li = lc_1 = eb = 0, bs = i3;
              for (var j = 0; j < 286; ++j)
                lf[j] = 0;
              for (var j = 0; j < 30; ++j)
                df[j] = 0;
            }
            var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
            if (rem > 2 && hv == hsh(i3 - dif)) {
              var maxn = Math.min(n, rem) - 1;
              var maxd = Math.min(32767, i3);
              var ml = Math.min(258, rem);
              while (dif <= maxd && --ch_1 && imod != pimod) {
                if (dat[i3 + l] == dat[i3 + l - dif]) {
                  var nl = 0;
                  for (; nl < ml && dat[i3 + nl] == dat[i3 + nl - dif]; ++nl)
                    ;
                  if (nl > l) {
                    l = nl, d = dif;
                    if (nl > maxn)
                      break;
                    var mmd = Math.min(dif, nl - 2);
                    var md = 0;
                    for (var j = 0; j < mmd; ++j) {
                      var ti = i3 - dif + j & 32767;
                      var pti = prev[ti];
                      var cd = ti - pti & 32767;
                      if (cd > md)
                        md = cd, pimod = ti;
                    }
                  }
                }
                imod = pimod, pimod = prev[imod];
                dif += imod - pimod & 32767;
              }
            }
            if (d) {
              syms[li++] = 268435456 | revfl2[l] << 18 | revfd2[d];
              var lin = revfl2[l] & 31, din = revfd2[d] & 31;
              eb += fleb2[lin] + fdeb2[din];
              ++lf[257 + lin];
              ++df[din];
              wi = i3 + l;
              ++lc_1;
            } else {
              syms[li++] = dat[i3];
              ++lf[dat[i3]];
            }
          }
        }
        for (i3 = Math.max(i3, wi); i3 < s; ++i3) {
          syms[li++] = dat[i3];
          ++lf[dat[i3]];
        }
        pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i3 - bs, pos);
        if (!lst) {
          st.r = pos & 7 | w[pos / 8 | 0] << 3;
          pos -= 7;
          st.h = head, st.p = prev, st.i = i3;
        }
      } else {
        var z = Math.max(s, wi + lst);
        for (var i3 = wi; i3 < z; i3 += 65535) {
          var e = i3 + 65535;
          if (e >= s) {
            w[pos / 8 | 0] = lst;
            e = s;
          }
          pos = wfblk(w, pos + 1, dat.subarray(i3, e));
        }
        st.i = s;
      }
      return slc2(o, 0, pre + shft2(pos) + post);
    };
    var crct = /* @__PURE__ */ (function() {
      var t = new Int32Array(256);
      for (var i3 = 0; i3 < 256; ++i3) {
        var c = i3, k = 9;
        while (--k)
          c = (c & 1 && -306674912) ^ c >>> 1;
        t[i3] = c;
      }
      return t;
    })();
    var crc = function() {
      var c = -1;
      return {
        p: function(d) {
          var cr = c;
          for (var i3 = 0; i3 < d.length; ++i3)
            cr = crct[cr & 255 ^ d[i3]] ^ cr >>> 8;
          c = cr;
        },
        d: function() {
          return ~c;
        }
      };
    };
    var adler = function() {
      var a = 1, b = 0;
      return {
        p: function(d) {
          var n = a, m = b;
          var l = d.length | 0;
          for (var i3 = 0; i3 != l; ) {
            var e = Math.min(i3 + 2655, l);
            for (; i3 < e; ++i3)
              m += n += d[i3];
            n = (n & 65535) + 15 * (n >> 16), m = (m & 65535) + 15 * (m >> 16);
          }
          a = n, b = m;
        },
        d: function() {
          a %= 65521, b %= 65521;
          return (a & 255) << 24 | (a & 65280) << 8 | (b & 255) << 8 | b >> 8;
        }
      };
    };
    var dopt = function(dat, opt, pre, post, st) {
      if (!st) {
        st = { l: 1 };
        if (opt.dictionary) {
          var dict = opt.dictionary.subarray(-32768);
          var newDat = new u82(dict.length + dat.length);
          newDat.set(dict);
          newDat.set(dat, dict.length);
          dat = newDat;
          st.w = dict.length;
        }
      }
      return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
    };
    var mrg = function(a, b) {
      var o = {};
      for (var k in a)
        o[k] = a[k];
      for (var k in b)
        o[k] = b[k];
      return o;
    };
    var wcln = function(fn, fnStr, td3) {
      var dt = fn();
      var st = fn.toString();
      var ks = st.slice(st.indexOf("[") + 1, st.lastIndexOf("]")).replace(/\s+/g, "").split(",");
      for (var i3 = 0; i3 < dt.length; ++i3) {
        var v = dt[i3], k = ks[i3];
        if (typeof v == "function") {
          fnStr += ";" + k + "=";
          var st_1 = v.toString();
          if (v.prototype) {
            if (st_1.indexOf("[native code]") != -1) {
              var spInd = st_1.indexOf(" ", 8) + 1;
              fnStr += st_1.slice(spInd, st_1.indexOf("(", spInd));
            } else {
              fnStr += st_1;
              for (var t in v.prototype)
                fnStr += ";" + k + ".prototype." + t + "=" + v.prototype[t].toString();
            }
          } else
            fnStr += st_1;
        } else
          td3[k] = v;
      }
      return fnStr;
    };
    var ch = [];
    var wrkr = function(fns, init, exec, id, cb) {
      if (!ch[id]) {
        var fnStr = "", td_1 = {};
        for (var i3 = 0; i3 < fns.length; ++i3)
          fnStr = wcln(fns[i3], fnStr, td_1);
        ch[id] = { c: fnStr, e: td_1 };
      }
      var td3 = mrg({}, ch[id].e);
      return (0, node_worker_1.default)(ch[id].c + ";$x$=" + exec.toString() + ";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];" + init + "}", id, td3, cb);
    };
    var bInflt = function() {
      return [u82, u162, i322, fleb2, fdeb2, clim2, fl2, fd2, flrm2, fdrm2, rev2, ec2, hMap2, max2, bits2, bits162, shft2, slc2, err2, inflt2, inflateSync2, pbf, gopt];
    };
    var bDflt = function() {
      return [u82, u162, i322, fleb2, fdeb2, clim2, revfl2, revfd2, flm, flt2, fdm, fdt2, rev2, deo, et2, hMap2, wbits, wbits16, hTree, ln, lc, clen, wfblk, wblk, shft2, slc2, dflt, dopt, deflateSync, pbf];
    };
    var gze = function() {
      return [gzh, gzhl, wbytes, crc, crct];
    };
    var guze = function() {
      return [gzs, gzl];
    };
    var zle = function() {
      return [zlh, wbytes, adler];
    };
    var zule = function() {
      return [zls];
    };
    var pbf = function(msg) {
      return postMessage(msg, [msg.buffer]);
    };
    var gopt = function(o) {
      return o && {
        out: o.size && new u82(o.size),
        dictionary: o.dictionary
      };
    };
    var cbify = function(dat, opts, fns, exec, id, cb) {
      var w = wrkr(fns, "onmessage=$x$", exec, id, function(err3, dat2) {
        w.terminate();
        cb(err3, dat2);
      });
      w.postMessage([dat, opts], opts.consume ? [dat.buffer] : []);
      return function() {
        w.terminate();
      };
    };
    var astrmify = function(fns, strm, opts, mkstrm, id, flush, ext) {
      var t = 0;
      var w = wrkr(
        fns,
        // unfortunately necessary to avoid minifier mangling $x$
        "var s;onmessage=function(e){var m=e.data;Array.isArray(m)?m[0]?(s.push(m[0],m[1]),postMessage([m[0].length])):s.flush(m[1]):(s=$x$(m)).ondata=function(d,f){postMessage([d,f],[d.buffer])}}",
        mkstrm,
        id,
        function(e, dat) {
          if (!strm.ondata)
            err2(5);
          if (e)
            w.terminate(), strm.ondata(e, null, null);
          else if (!Array.isArray(dat))
            ext(dat);
          else if (dat.length == 1) {
            strm.queuedSize -= dat[0];
            if (strm.ondrain)
              strm.ondrain(dat[0]);
            if (t == 3 && !strm.queuedSize)
              w.terminate();
          } else {
            if (dat[1])
              t |= 2;
            strm.ondata(e, dat[0], dat[1]);
          }
        }
      );
      w.postMessage(opts);
      strm.queuedSize = 0;
      strm.push = function(d, f) {
        if (!strm.ondata)
          err2(5);
        if (t)
          strm.ondata(err2(4, 0, 1), null, null);
        strm.queuedSize += d.length;
        if (f)
          t |= 1;
        w.postMessage([d, f], Object.prototype.toString.call(d.buffer) == "[object ArrayBuffer]" ? [d.buffer] : []);
      };
      strm.terminate = function() {
        w.terminate();
      };
      if (flush) {
        strm.flush = function(sync) {
          w.postMessage([0, sync]);
        };
      }
    };
    var b22 = function(d, b) {
      return d[b] | d[b + 1] << 8;
    };
    var b42 = function(d, b) {
      return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
    };
    var b82 = function(d, b) {
      return b42(d, b) + b42(d, b + 4) * 4294967296;
    };
    var wbytes = function(d, b, v) {
      for (; v; ++b)
        d[b] = v, v >>>= 8;
    };
    var wbytes8 = function(d, b, v) {
      for (; v; ++b)
        v -= d[b] = v % 256, v /= 256;
    };
    var gzh = function(c, o) {
      var fn = o.filename;
      c[0] = 31, c[1] = 139, c[2] = 8, c[8] = o.level < 2 ? 4 : o.level == 9 ? 2 : 0, c[9] = 3;
      if (o.mtime != 0)
        wbytes(c, 4, Math.floor(new Date(o.mtime || Date.now()) / 1e3));
      if (fn) {
        c[3] = 8;
        for (var i3 = 0; i3 <= fn.length; ++i3)
          c[i3 + 10] = fn.charCodeAt(i3);
      }
    };
    var gzs = function(d) {
      if (d[0] != 31 || d[1] != 139 || d[2] != 8)
        err2(6, "invalid gzip data");
      var flg = d[3];
      var st = 10;
      if (flg & 4)
        st += (d[10] | d[11] << 8) + 2;
      for (var zs = (flg >> 3 & 1) + (flg >> 4 & 1); zs > 0; zs -= !d[st++])
        ;
      return st + (flg & 2);
    };
    var gzl = function(d) {
      var l = d.length;
      return (d[l - 4] | d[l - 3] << 8 | d[l - 2] << 16 | d[l - 1] << 24) >>> 0;
    };
    var gzhl = function(o) {
      return 10 + (o.filename ? o.filename.length + 1 : 0);
    };
    var zlh = function(c, o) {
      var lv = o.level, fl3 = lv == 0 ? 0 : lv < 6 ? 1 : lv == 9 ? 3 : 2;
      c[0] = 120, c[1] = fl3 << 6 | (o.dictionary && 32);
      c[1] |= 31 - (c[0] << 8 | c[1]) % 31;
      if (o.dictionary) {
        var h = adler();
        h.p(o.dictionary);
        wbytes(c, 2, h.d());
      }
    };
    var zls = function(d, dict) {
      if ((d[0] & 15) != 8 || d[0] >> 4 > 7 || (d[0] << 8 | d[1]) % 31)
        err2(6, "invalid zlib data");
      if ((d[1] >> 5 & 1) == +!dict)
        err2(6, "invalid zlib data: " + (d[1] & 32 ? "need" : "unexpected") + " dictionary");
      return (d[1] >> 3 & 4) + 2;
    };
    function StrmOpt(opts, cb) {
      if (typeof opts == "function")
        cb = opts, opts = {};
      this.ondata = cb;
      return opts;
    }
    var Deflate = /* @__PURE__ */ (function() {
      function Deflate2(opts, cb) {
        if (typeof opts == "function")
          cb = opts, opts = {};
        this.ondata = cb;
        this.o = opts || {};
        this.s = { l: 0, z: 0 };
        this.b = new u82(98304);
        if (this.o.dictionary) {
          var dict = this.o.dictionary.subarray(-32768);
          this.b.set(dict);
          this.s.z = this.s.w = dict.length;
        }
      }
      Deflate2.prototype.p = function(c, f) {
        this.ondata(dopt(c, this.o, 0, 0, this.s), f);
      };
      Deflate2.prototype.push = function(chunk, final) {
        if (!this.ondata)
          err2(5);
        if (this.s.l)
          err2(4);
        var endLen = chunk.length + this.s.z;
        if (endLen > this.b.length) {
          if (endLen > 2 * this.b.length - 32768) {
            var newBuf = new u82(endLen & -32768);
            newBuf.set(this.b.subarray(0, this.s.z));
            this.b = newBuf;
          }
          var split = this.b.length - this.s.z;
          this.b.set(chunk.subarray(0, split), this.s.z);
          this.s.z = this.b.length;
          this.p(this.b, false);
          this.b.set(this.b.subarray(-32768));
          this.b.set(chunk.subarray(split), 32768);
          this.s.z = chunk.length - split + 32768;
          this.s.i = 32766, this.s.w = 32768;
        } else {
          this.b.set(chunk, this.s.z);
          this.s.z += chunk.length;
        }
        this.s.l = final & 1;
        if (this.s.z > this.s.w + 8191 || final) {
          this.p(this.b, final || false);
          this.s.w = this.s.i, this.s.i -= 2;
        }
        if (final) {
          this.s = this.o = { l: 1 };
          this.b = et2;
        }
      };
      Deflate2.prototype.flush = function(sync) {
        if (!this.ondata)
          err2(5);
        if (this.s.l)
          err2(4);
        this.p(this.b, false);
        this.s.w = this.s.i, this.s.i -= 2;
        if (sync) {
          var c = new u82(6);
          c[0] = this.s.r >> 3;
          var ep = wfblk(c, (this.s.r & 7) + 1, et2);
          this.s.r = 0;
          this.ondata(c.subarray(0, ep >> 3), false);
        }
      };
      return Deflate2;
    })();
    exports.Deflate = Deflate;
    var AsyncDeflate = /* @__PURE__ */ (function() {
      function AsyncDeflate2(opts, cb) {
        astrmify([
          bDflt,
          function() {
            return [Deflate];
          }
        ], this, StrmOpt.call(this, opts, cb), function(o) {
          return new Deflate(o);
        }, 6, 1);
      }
      return AsyncDeflate2;
    })();
    exports.AsyncDeflate = AsyncDeflate;
    function deflate(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      return cbify(data, opts, [
        bDflt
      ], function(ev) {
        return pbf(deflateSync(ev.data[0], ev.data[1]));
      }, 0, cb);
    }
    function deflateSync(data, opts) {
      return dopt(data, opts || {}, 0, 0);
    }
    var Inflate = /* @__PURE__ */ (function() {
      function Inflate2(opts, cb) {
        if (typeof opts == "function")
          cb = opts, opts = {};
        this.ondata = cb;
        var dict = opts && opts.dictionary && opts.dictionary.subarray(-32768);
        this.s = { i: 0, b: dict ? dict.length : 0 };
        this.o = new u82(32768);
        this.p = new u82(0);
        if (dict)
          this.o.set(dict);
      }
      Inflate2.prototype.e = function(c) {
        if (!this.ondata)
          err2(5);
        if (this.d)
          err2(4);
        if (!this.p.length)
          this.p = c;
        else if (c.length) {
          var n = new u82(this.p.length + c.length);
          n.set(this.p), n.set(c, this.p.length), this.p = n;
        }
      };
      Inflate2.prototype.c = function(final) {
        this.s.i = +(this.d = final || false);
        var bts = this.s.b;
        var dt = inflt2(this.p, this.s, this.o);
        this.ondata(slc2(dt, bts, this.s.b), this.d);
        this.o = new u82(dt.buffer, dt.byteOffset);
        if (this.s.b > 262144) {
          var w = this.o.subarray(this.s.b - 32768, this.s.b);
          if (this.o.length > 1048575)
            this.o = new u82(524288);
          this.o.set(w), this.s.b = 32768;
        }
        this.p = slc2(this.p, this.s.p / 8 | 0), this.s.p &= 7;
      };
      Inflate2.prototype.push = function(chunk, final) {
        this.e(chunk), this.c(final);
      };
      return Inflate2;
    })();
    exports.Inflate = Inflate;
    var AsyncInflate = /* @__PURE__ */ (function() {
      function AsyncInflate2(opts, cb) {
        astrmify([
          bInflt,
          function() {
            return [Inflate];
          }
        ], this, StrmOpt.call(this, opts, cb), function(o) {
          return new Inflate(o);
        }, 7, 0);
      }
      return AsyncInflate2;
    })();
    exports.AsyncInflate = AsyncInflate;
    function inflate(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      return cbify(data, opts, [
        bInflt
      ], function(ev) {
        return pbf(inflateSync2(ev.data[0], gopt(ev.data[1])));
      }, 1, cb);
    }
    function inflateSync2(data, opts) {
      return inflt2(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
    }
    var Gzip = /* @__PURE__ */ (function() {
      function Gzip2(opts, cb) {
        this.c = crc();
        this.l = 0;
        this.v = 1;
        Deflate.call(this, opts, cb);
      }
      Gzip2.prototype.push = function(chunk, final) {
        this.c.p(chunk);
        this.l += chunk.length;
        Deflate.prototype.push.call(this, chunk, final);
      };
      Gzip2.prototype.p = function(c, f) {
        var raw = dopt(c, this.o, this.v && gzhl(this.o), f && 8, this.s);
        if (this.v)
          gzh(raw, this.o), this.v = 0;
        if (f)
          wbytes(raw, raw.length - 8, this.c.d()), wbytes(raw, raw.length - 4, this.l);
        this.ondata(raw, f);
      };
      Gzip2.prototype.flush = function(sync) {
        Deflate.prototype.flush.call(this, sync);
      };
      return Gzip2;
    })();
    exports.Gzip = Gzip;
    exports.Compress = Gzip;
    var AsyncGzip = /* @__PURE__ */ (function() {
      function AsyncGzip2(opts, cb) {
        astrmify([
          bDflt,
          gze,
          function() {
            return [Deflate, Gzip];
          }
        ], this, StrmOpt.call(this, opts, cb), function(o) {
          return new Gzip(o);
        }, 8, 1);
      }
      return AsyncGzip2;
    })();
    exports.AsyncGzip = AsyncGzip;
    exports.AsyncCompress = AsyncGzip;
    function gzip(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      return cbify(data, opts, [
        bDflt,
        gze,
        function() {
          return [gzipSync];
        }
      ], function(ev) {
        return pbf(gzipSync(ev.data[0], ev.data[1]));
      }, 2, cb);
    }
    function gzipSync(data, opts) {
      if (!opts)
        opts = {};
      var c = crc(), l = data.length;
      c.p(data);
      var d = dopt(data, opts, gzhl(opts), 8), s = d.length;
      return gzh(d, opts), wbytes(d, s - 8, c.d()), wbytes(d, s - 4, l), d;
    }
    var Gunzip = /* @__PURE__ */ (function() {
      function Gunzip2(opts, cb) {
        this.v = 1;
        this.r = 0;
        Inflate.call(this, opts, cb);
      }
      Gunzip2.prototype.push = function(chunk, final) {
        for (; ; ) {
          Inflate.prototype.e.call(this, chunk);
          this.r += chunk.length;
          if (this.v) {
            var p2 = this.p.subarray(this.v - 1);
            var s = p2.length > 3 ? gzs(p2) : 4;
            if (s > p2.length) {
              if (!final)
                return;
            } else if (this.v > 1 && this.onmember) {
              this.onmember(this.r - p2.length);
            }
            this.p = p2.subarray(s), this.v = 0;
          }
          Inflate.prototype.c.call(this, 0);
          if (!this.s.f || this.s.l)
            break;
          this.v = shft2(this.s.p) + 9;
          this.s = { i: 0 };
          this.o = new u82(0);
          chunk = new u82(0);
        }
        if (final) {
          Inflate.prototype.c.call(this, final);
        }
      };
      return Gunzip2;
    })();
    exports.Gunzip = Gunzip;
    var AsyncGunzip = /* @__PURE__ */ (function() {
      function AsyncGunzip2(opts, cb) {
        var _this = this;
        astrmify([
          bInflt,
          guze,
          function() {
            return [Inflate, Gunzip];
          }
        ], this, StrmOpt.call(this, opts, cb), function(o) {
          var strm = new Gunzip(o);
          strm.onmember = function(offset) {
            return postMessage(offset);
          };
          return strm;
        }, 9, 0, function(offset) {
          return _this.onmember && _this.onmember(offset);
        });
      }
      return AsyncGunzip2;
    })();
    exports.AsyncGunzip = AsyncGunzip;
    function gunzip(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      return cbify(data, opts, [
        bInflt,
        guze,
        function() {
          return [gunzipSync];
        }
      ], function(ev) {
        return pbf(gunzipSync(ev.data[0], ev.data[1]));
      }, 3, cb);
    }
    function gunzipSync(data, opts) {
      var st = gzs(data), sc = data.length - st - 8, su = gzl(data);
      if (sc < 0 || su > sc * 1032)
        err2(6, "invalid gzip data");
      return inflt2(data.subarray(st, -8), { i: 2 }, opts && opts.out || new u82(su), opts && opts.dictionary);
    }
    var Zlib = /* @__PURE__ */ (function() {
      function Zlib2(opts, cb) {
        this.c = adler();
        this.v = 1;
        Deflate.call(this, opts, cb);
      }
      Zlib2.prototype.push = function(chunk, final) {
        this.c.p(chunk);
        Deflate.prototype.push.call(this, chunk, final);
      };
      Zlib2.prototype.p = function(c, f) {
        var raw = dopt(c, this.o, this.v && (this.o.dictionary ? 6 : 2), f && 4, this.s);
        if (this.v)
          zlh(raw, this.o), this.v = 0;
        if (f)
          wbytes(raw, raw.length - 4, this.c.d());
        this.ondata(raw, f);
      };
      Zlib2.prototype.flush = function(sync) {
        Deflate.prototype.flush.call(this, sync);
      };
      return Zlib2;
    })();
    exports.Zlib = Zlib;
    var AsyncZlib = /* @__PURE__ */ (function() {
      function AsyncZlib2(opts, cb) {
        astrmify([
          bDflt,
          zle,
          function() {
            return [Deflate, Zlib];
          }
        ], this, StrmOpt.call(this, opts, cb), function(o) {
          return new Zlib(o);
        }, 10, 1);
      }
      return AsyncZlib2;
    })();
    exports.AsyncZlib = AsyncZlib;
    function zlib(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      return cbify(data, opts, [
        bDflt,
        zle,
        function() {
          return [zlibSync];
        }
      ], function(ev) {
        return pbf(zlibSync(ev.data[0], ev.data[1]));
      }, 4, cb);
    }
    function zlibSync(data, opts) {
      if (!opts)
        opts = {};
      var a = adler();
      a.p(data);
      var d = dopt(data, opts, opts.dictionary ? 6 : 2, 4);
      return zlh(d, opts), wbytes(d, d.length - 4, a.d()), d;
    }
    var Unzlib = /* @__PURE__ */ (function() {
      function Unzlib2(opts, cb) {
        Inflate.call(this, opts, cb);
        this.v = opts && opts.dictionary ? 2 : 1;
      }
      Unzlib2.prototype.push = function(chunk, final) {
        Inflate.prototype.e.call(this, chunk);
        if (this.v) {
          if (this.p.length < 6 && !final)
            return;
          this.p = this.p.subarray(zls(this.p, this.v - 1)), this.v = 0;
        }
        if (final) {
          if (this.p.length < 4)
            err2(6, "invalid zlib data");
          this.p = this.p.subarray(0, -4);
        }
        Inflate.prototype.c.call(this, final);
      };
      return Unzlib2;
    })();
    exports.Unzlib = Unzlib;
    var AsyncUnzlib = /* @__PURE__ */ (function() {
      function AsyncUnzlib2(opts, cb) {
        astrmify([
          bInflt,
          zule,
          function() {
            return [Inflate, Unzlib];
          }
        ], this, StrmOpt.call(this, opts, cb), function(o) {
          return new Unzlib(o);
        }, 11, 0);
      }
      return AsyncUnzlib2;
    })();
    exports.AsyncUnzlib = AsyncUnzlib;
    function unzlib(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      return cbify(data, opts, [
        bInflt,
        zule,
        function() {
          return [unzlibSync];
        }
      ], function(ev) {
        return pbf(unzlibSync(ev.data[0], gopt(ev.data[1])));
      }, 5, cb);
    }
    function unzlibSync(data, opts) {
      return inflt2(data.subarray(zls(data, opts && opts.dictionary), -4), { i: 2 }, opts && opts.out, opts && opts.dictionary);
    }
    var Decompress = /* @__PURE__ */ (function() {
      function Decompress2(opts, cb) {
        this.o = StrmOpt.call(this, opts, cb) || {};
        this.G = Gunzip;
        this.I = Inflate;
        this.Z = Unzlib;
      }
      Decompress2.prototype.i = function() {
        var _this = this;
        this.s.ondata = function(dat, final) {
          _this.ondata(dat, final);
        };
      };
      Decompress2.prototype.push = function(chunk, final) {
        if (!this.ondata)
          err2(5);
        if (!this.s) {
          if (this.p && this.p.length) {
            var n = new u82(this.p.length + chunk.length);
            n.set(this.p), n.set(chunk, this.p.length);
            this.p = n;
          } else
            this.p = chunk;
          if (this.p.length > 2 || final) {
            this.s = this.p[0] == 31 && this.p[1] == 139 && this.p[2] == 8 ? new this.G(this.o) : (this.p[0] & 15) != 8 || this.p[0] >> 4 > 7 || (this.p[0] << 8 | this.p[1]) % 31 ? new this.I(this.o) : new this.Z(this.o);
            this.i();
            this.s.push(this.p, final);
            this.p = null;
          }
        } else
          this.s.push(chunk, final);
      };
      return Decompress2;
    })();
    exports.Decompress = Decompress;
    var AsyncDecompress = /* @__PURE__ */ (function() {
      function AsyncDecompress2(opts, cb) {
        Decompress.call(this, opts, cb);
        this.queuedSize = 0;
        this.G = AsyncGunzip;
        this.I = AsyncInflate;
        this.Z = AsyncUnzlib;
      }
      AsyncDecompress2.prototype.i = function() {
        var _this = this;
        this.s.ondata = function(err3, dat, final) {
          _this.ondata(err3, dat, final);
        };
        this.s.ondrain = function(size) {
          _this.queuedSize -= size;
          if (_this.ondrain)
            _this.ondrain(size);
        };
      };
      AsyncDecompress2.prototype.push = function(chunk, final) {
        this.queuedSize += chunk.length;
        Decompress.prototype.push.call(this, chunk, final);
      };
      return AsyncDecompress2;
    })();
    exports.AsyncDecompress = AsyncDecompress;
    function decompress(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      return data[0] == 31 && data[1] == 139 && data[2] == 8 ? gunzip(data, opts, cb) : (data[0] & 15) != 8 || data[0] >> 4 > 7 || (data[0] << 8 | data[1]) % 31 ? inflate(data, opts, cb) : unzlib(data, opts, cb);
    }
    function decompressSync(data, opts) {
      return data[0] == 31 && data[1] == 139 && data[2] == 8 ? gunzipSync(data, opts) : (data[0] & 15) != 8 || data[0] >> 4 > 7 || (data[0] << 8 | data[1]) % 31 ? inflateSync2(data, opts) : unzlibSync(data, opts);
    }
    var fltn = function(d, p2, t, o) {
      for (var k in d) {
        var val = d[k], n = p2 + k, op = o;
        if (Array.isArray(val))
          op = mrg(o, val[1]), val = val[0];
        if (ArrayBuffer.isView(val))
          t[n] = [val, op];
        else {
          t[n += "/"] = [new u82(0), op];
          fltn(val, n, t, o);
        }
      }
    };
    var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
    var td2 = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
    var tds2 = 0;
    try {
      td2.decode(et2, { stream: true });
      tds2 = 1;
    } catch (e) {
    }
    var dutf82 = function(d) {
      for (var r = "", i3 = 0; ; ) {
        var c = d[i3++];
        var eb = (c > 127) + (c > 223) + (c > 239);
        if (i3 + eb > d.length)
          return { s: r, r: slc2(d, i3 - 1) };
        if (!eb)
          r += String.fromCharCode(c);
        else if (eb == 3) {
          c = ((c & 15) << 18 | (d[i3++] & 63) << 12 | (d[i3++] & 63) << 6 | d[i3++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
        } else if (eb & 1)
          r += String.fromCharCode((c & 31) << 6 | d[i3++] & 63);
        else
          r += String.fromCharCode((c & 15) << 12 | (d[i3++] & 63) << 6 | d[i3++] & 63);
      }
    };
    var DecodeUTF8 = /* @__PURE__ */ (function() {
      function DecodeUTF82(cb) {
        this.ondata = cb;
        if (tds2)
          this.t = new TextDecoder();
        else
          this.p = et2;
      }
      DecodeUTF82.prototype.push = function(chunk, final) {
        if (!this.ondata)
          err2(5);
        final = !!final;
        if (this.t) {
          this.ondata(this.t.decode(chunk, { stream: true }), final);
          if (final) {
            if (this.t.decode().length)
              err2(8);
            this.t = null;
          }
          return;
        }
        if (!this.p)
          err2(4);
        var dat = new u82(this.p.length + chunk.length);
        dat.set(this.p);
        dat.set(chunk, this.p.length);
        var _a3 = dutf82(dat), s = _a3.s, r = _a3.r;
        if (final) {
          if (r.length)
            err2(8);
          this.p = null;
        } else
          this.p = r;
        this.ondata(s, final);
      };
      return DecodeUTF82;
    })();
    exports.DecodeUTF8 = DecodeUTF8;
    var EncodeUTF8 = /* @__PURE__ */ (function() {
      function EncodeUTF82(cb) {
        this.ondata = cb;
        this.p = "";
      }
      EncodeUTF82.prototype.push = function(chunk, final) {
        if (!this.ondata)
          err2(5);
        if (this.d)
          err2(4);
        chunk = this.p + chunk;
        if (chunk && !final) {
          var end = chunk.length - ((chunk.charCodeAt(chunk.length - 1) & 64512) == 55296);
          this.p = chunk.slice(end);
          chunk = chunk.slice(0, end);
        }
        this.ondata(strToU8(chunk), this.d = final || false);
      };
      return EncodeUTF82;
    })();
    exports.EncodeUTF8 = EncodeUTF8;
    function strToU8(str, latin1) {
      if (latin1) {
        var ar_1 = new u82(str.length);
        for (var i3 = 0; i3 < str.length; ++i3)
          ar_1[i3] = str.charCodeAt(i3);
        return ar_1;
      }
      if (te)
        return te.encode(str);
      var l = str.length;
      var ar = new u82(str.length + (str.length >> 1));
      var ai = 0;
      var w = function(v) {
        ar[ai++] = v;
      };
      for (var i3 = 0; i3 < l; ++i3) {
        if (ai + 5 > ar.length) {
          var n = new u82(ai + 8 + (l - i3 << 1));
          n.set(ar);
          ar = n;
        }
        var c = str.charCodeAt(i3);
        if (c < 128 || latin1)
          w(c);
        else if (c < 2048)
          w(192 | c >> 6), w(128 | c & 63);
        else if (c > 55295 && c < 57344)
          c = 65536 + ((c & 1023) << 10) | str.charCodeAt(++i3) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
        else
          w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
      }
      return slc2(ar, 0, ai);
    }
    function strFromU82(dat, latin1) {
      if (latin1) {
        var r = "";
        for (var i3 = 0; i3 < dat.length; i3 += 16384)
          r += String.fromCharCode.apply(null, dat.subarray(i3, i3 + 16384));
        return r;
      } else if (td2) {
        return td2.decode(dat);
      } else {
        var _a3 = dutf82(dat), s = _a3.s, r = _a3.r;
        if (r.length)
          err2(8);
        return s;
      }
    }
    var dbf = function(l) {
      return l == 1 ? 3 : l < 6 ? 2 : l == 9 ? 1 : 0;
    };
    var slzh2 = function(d, b) {
      return b + 30 + b22(d, b + 26) + b22(d, b + 28);
    };
    var dzs2 = function(d, u, c) {
      return u ? strFromU82(d) : c ? c(d) : strFromU82(d, true);
    };
    var rzd2 = function(e) {
      return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
    };
    var zh2 = function(d, b, c) {
      var fnl = b22(d, b + 28), efl = b22(d, b + 30), fn = dzs2(d.subarray(b + 46, b + 46 + fnl), b22(d, b + 8) & 2048, c), es = b + 46 + fnl;
      var _a3 = z64hs2(d, es, efl, b42(d, b + 20), b42(d, b + 24), b42(d, b + 42)), sc = _a3[0], su = _a3[1], off = _a3[2];
      return [b22(d, b + 10), rzd2(b42(d, b + 12)), sc, su, fn, es + efl + b22(d, b + 32), b42(d, b + 38), off];
    };
    var z64hs2 = function(d, b, l, sc, su, off) {
      var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
      var nf = nsc + nsu + noff;
      if (nf) {
        for (; b + 4 < e; b += 4 + b22(d, b + 2)) {
          if (b22(d, b) == 1) {
            return [
              nsc ? b82(d, b + 4 + 8 * nsu) : sc,
              nsu ? b82(d, b + 4) : su,
              noff ? b82(d, b + 4 + 8 * (nsu + nsc)) : off,
              1
            ];
          }
        }
      }
      return [sc, su, off, 0];
    };
    var exfl = function(ex) {
      var le = 0;
      if (ex) {
        for (var k in ex) {
          var l = ex[k].length;
          le += l + 4;
        }
      }
      if (le > 65535)
        err2(9);
      return le;
    };
    var z64es = function(su, sc, lh) {
      return Math.max(su, sc, lh) > 4294967295 ? lh < 0 ? 20 : 28 : 0;
    };
    var wzh = function(d, b, f, fn, u, c, ce, co) {
      var fl3 = fn.length, col = co && co.length;
      var ex = f.extra, su = f.size;
      if (ex && ex[1])
        err2(9);
      wbytes(d, b, ce >= 0 ? 33639248 : 67324752), b += 4;
      if (ce >= 0)
        d[b++] = 20, d[b++] = f.os;
      d[b] = 20, b += 2;
      d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
      d[b++] = f.compression, d[b++] = f.compression >> 8;
      var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
      if (y < 0 || y > 119)
        err2(10);
      wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
      if (c >= 0) {
        var z64s = z64es(su, c, ce);
        if (z64s) {
          var z64e = new u82(z64s - 4);
          ex = mrg(ex || {}, { 1: z64e });
          wbytes8(z64e, 0, su);
          wbytes8(z64e, 8, c);
          if (ce >= 0) {
            wbytes8(z64e, 16, ce);
            ce = 4294967295;
          }
          su = c = 4294967295;
        }
        wbytes(d, b, f.crc);
        wbytes(d, b + 4, c);
        wbytes(d, b + 8, su);
      }
      wbytes(d, b + 12, fl3);
      wbytes(d, b + 14, exfl(ex)), b += 16;
      if (ce >= 0) {
        wbytes(d, b, col);
        wbytes(d, b + 6, f.attrs);
        wbytes(d, b + 10, ce), b += 14;
      }
      d.set(fn, b);
      b += fl3;
      for (var k in ex) {
        var exf = ex[k], l = exf.length;
        wbytes(d, b, +k);
        wbytes(d, b + 2, l);
        d.set(exf, b + 4), b += 4 + l;
      }
      if (col)
        d.set(co, b), b += col;
      return b;
    };
    var zfl = function(c, e) {
      return c > 65535 || e > 4294967295 ? 98 : 22;
    };
    var wzf = function(o, b, p2, c, d, e) {
      if (c > 65535 || e > 4294967295) {
        wbytes(o, b, 101075792);
        o[b + 4] = 44;
        o[b + 12] = o[b + 14] = 45;
        wbytes8(o, b + 24, c);
        wbytes8(o, b + 32, c);
        wbytes8(o, b + 40, d);
        wbytes8(o, b + 48, e);
        wbytes(o, b + 56, 117853008);
        wbytes8(o, b + 64, b + p2);
        o[b + 72] = 1;
        c = 65535, d = e = 4294967295, b += 76;
      }
      wbytes(o, b, 101010256);
      wbytes(o, b + 8, c);
      wbytes(o, b + 10, c);
      wbytes(o, b + 12, d);
      wbytes(o, b + 16, e);
    };
    var ZipPassThrough = /* @__PURE__ */ (function() {
      function ZipPassThrough2(filename) {
        this.filename = filename;
        this.c = crc();
        this.size = 0;
        this.compression = 0;
      }
      ZipPassThrough2.prototype.process = function(chunk, final) {
        this.ondata(null, chunk, final);
      };
      ZipPassThrough2.prototype.push = function(chunk, final) {
        if (!this.ondata)
          err2(5);
        this.c.p(chunk);
        this.size += chunk.length;
        if (final)
          this.crc = this.c.d();
        this.process(chunk, final || false);
      };
      return ZipPassThrough2;
    })();
    exports.ZipPassThrough = ZipPassThrough;
    var ZipDeflate = /* @__PURE__ */ (function() {
      function ZipDeflate2(filename, opts) {
        var _this = this;
        if (!opts)
          opts = {};
        ZipPassThrough.call(this, filename);
        this.d = new Deflate(opts, function(dat, final) {
          _this.ondata(null, dat, final);
        });
        this.compression = 8;
        this.flag = dbf(opts.level);
      }
      ZipDeflate2.prototype.process = function(chunk, final) {
        try {
          this.d.push(chunk, final);
        } catch (e) {
          this.ondata(e, null, null);
        }
      };
      ZipDeflate2.prototype.push = function(chunk, final) {
        ZipPassThrough.prototype.push.call(this, chunk, final);
      };
      return ZipDeflate2;
    })();
    exports.ZipDeflate = ZipDeflate;
    var AsyncZipDeflate = /* @__PURE__ */ (function() {
      function AsyncZipDeflate2(filename, opts) {
        var _this = this;
        if (!opts)
          opts = {};
        ZipPassThrough.call(this, filename);
        this.d = new AsyncDeflate(opts, function(err3, dat, final) {
          _this.ondata(err3, dat, final);
        });
        this.compression = 8;
        this.flag = dbf(opts.level);
        this.terminate = this.d.terminate;
      }
      AsyncZipDeflate2.prototype.process = function(chunk, final) {
        this.d.push(chunk, final);
      };
      AsyncZipDeflate2.prototype.push = function(chunk, final) {
        ZipPassThrough.prototype.push.call(this, chunk, final);
      };
      return AsyncZipDeflate2;
    })();
    exports.AsyncZipDeflate = AsyncZipDeflate;
    var Zip = /* @__PURE__ */ (function() {
      function Zip2(cb) {
        this.ondata = cb;
        this.u = [];
        this.d = 1;
      }
      Zip2.prototype.add = function(file) {
        var _this = this;
        if (!this.ondata)
          err2(5);
        try {
          if (this.d & 2)
            err2(4 + (this.d & 1) * 8);
          var f = strToU8(file.filename), fl_1 = f.length;
          var com = file.comment, o = com && strToU8(com), ol = o ? o.length : 0;
          var u = fl_1 != file.filename.length || o && com.length != ol;
          var hl_1 = fl_1 + exfl(file.extra) + 30;
          if (fl_1 > 65535)
            err2(11);
          if (ol > 65535)
            err2(15);
          var header = new u82(hl_1);
          wzh(header, 0, file, f, u, -1, -1);
          var chks_1 = [header];
          var pAll_1 = function() {
            for (var _i = 0, chks_2 = chks_1; _i < chks_2.length; _i++) {
              var chk = chks_2[_i];
              _this.ondata(null, chk, false);
            }
            chks_1 = [];
          };
          var tr_1 = this.d;
          this.d = 0;
          var ind_1 = this.u.length;
          var uf_1 = mrg(file, {
            f,
            u,
            o,
            t: function() {
              if (file.terminate)
                file.terminate();
            },
            r: function() {
              pAll_1();
              if (tr_1) {
                var nxt = _this.u[ind_1 + 1];
                if (nxt)
                  mt(nxt.r);
                else
                  _this.d = 1;
              }
              tr_1 = 1;
            }
          });
          var cl_1 = 0;
          file.ondata = function(err3, dat, final) {
            if (err3) {
              _this.ondata(err3, dat, final);
              _this.terminate();
            } else {
              cl_1 += dat.length;
              chks_1.push(dat);
              if (final) {
                var z64 = Math.max(cl_1, file.size) > 4294967295;
                var dd = new u82(z64 ? 24 : 16);
                wbytes(dd, 0, 134695760);
                wbytes(dd, 4, file.crc);
                wbytes8(dd, 8, cl_1);
                wbytes8(dd, z64 ? 16 : 12, file.size);
                chks_1.push(dd);
                uf_1.c = cl_1, uf_1.b = hl_1 + cl_1 + dd.length, uf_1.crc = file.crc, uf_1.size = file.size;
                if (tr_1)
                  uf_1.r();
                tr_1 = 1;
              } else if (tr_1)
                pAll_1();
            }
          };
          this.u.push(uf_1);
        } catch (e) {
          this.ondata(e, null, null);
        }
      };
      Zip2.prototype.end = function() {
        var _this = this;
        if (this.d & 2) {
          this.ondata(err2(4 + (this.d & 1) * 8, 0, 1), null, null);
          return;
        }
        if (this.d)
          this.e();
        else
          this.u.push({
            r: function() {
              if (!(_this.d & 1))
                return;
              _this.u.splice(-1, 1);
              _this.e();
            },
            t: function() {
            }
          });
        this.d = 3;
      };
      Zip2.prototype.e = function() {
        var bt = 0, l = 0, tl = 0, p2 = 0;
        for (var _i = 0, _a3 = this.u; _i < _a3.length; _i++) {
          var f = _a3[_i];
          tl += 46 + f.f.length + exfl(f.extra) + z64es(f.size, f.c, p2) + (f.o ? f.o.length : 0), p2 += f.b;
        }
        var out = new u82(tl + zfl(this.u.length, p2));
        for (var _b3 = 0, _c = this.u; _b3 < _c.length; _b3++) {
          var f = _c[_b3];
          bt = wzh(out, bt, f, f.f, f.u, f.c, l, f.o), l += f.b;
        }
        wzf(out, bt, p2, this.u.length, tl, l);
        this.ondata(null, out, true);
        this.d = 2;
      };
      Zip2.prototype.terminate = function() {
        for (var _i = 0, _a3 = this.u; _i < _a3.length; _i++) {
          var f = _a3[_i];
          f.t();
        }
        this.d = 2;
      };
      return Zip2;
    })();
    exports.Zip = Zip;
    function zip(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      var r = /* @__PURE__ */ Object.create(null);
      fltn(data, "", r, opts);
      var k = Object.keys(r);
      var lft = k.length, o = 0, tot = 0;
      var slft = lft, files = new Array(lft);
      var term = [];
      var tAll = function() {
        for (var i4 = 0; i4 < term.length; ++i4)
          term[i4]();
      };
      var cbd = function(a, b) {
        mt(function() {
          cb(a, b);
        });
      };
      mt(function() {
        cbd = cb;
      });
      var cbf = function() {
        var out = new u82(tot + zfl(slft, o)), oe = o, cdl = tot - o;
        for (var i4 = 0; i4 < slft; ++i4) {
          var f = files[i4];
          try {
            out.set(f.c, wzh(out, f.o, f, f.f, f.u, f.c.length, -1));
            o = wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m);
          } catch (e) {
            return cbd(e, null);
          }
        }
        wzf(out, o, 0, files.length, cdl, oe);
        cbd(null, out);
      };
      if (!lft)
        cbf();
      var _loop_1 = function(i4) {
        var fn = k[i4];
        var _a3 = r[fn], file = _a3[0], p2 = _a3[1];
        var c = crc(), size = file.length;
        c.p(file);
        var f = strToU8(fn), s = f.length;
        var com = p2.comment, m = com && strToU8(com), ms = m ? m.length : 0;
        var exl;
        var compression = p2.level == 0 ? 0 : 8;
        var cbl = function(e, d) {
          if (e) {
            i4 = slft;
            tAll();
            cbd(e, null);
          } else {
            var l = d.length;
            files[i4] = mrg(p2, {
              size,
              crc: c.d(),
              c: d,
              f,
              m,
              u: s != fn.length || m && com.length != ms,
              o,
              compression
            });
            var linc = 30 + s + exl + z64es(size, l, -1) + l;
            tot += linc + 46 + s + exl + z64es(size, l, o) + ms;
            o += linc;
            if (!--lft)
              cbf();
          }
        };
        try {
          exl = exfl(p2.extra);
          if (s > 65535)
            err2(11);
          if (ms > 65535)
            err2(15);
          if (!compression)
            cbl(null, file);
          else if (size < 16e4)
            mt(function() {
              try {
                cbl(null, deflateSync(file, p2));
              } catch (e) {
                cbl(e, null);
              }
            });
          else
            term.push(deflate(file, p2, cbl));
        } catch (e) {
          cbl(e, null);
        }
        out_i_1 = i4;
      };
      var out_i_1;
      for (var i3 = 0; i3 < slft; ++i3) {
        _loop_1(i3);
        i3 = out_i_1;
      }
      return tAll;
    }
    function zipSync(data, opts) {
      if (!opts)
        opts = {};
      var r = /* @__PURE__ */ Object.create(null);
      var files = [];
      fltn(data, "", r, opts);
      var o = 0;
      var tot = 0;
      for (var fn in r) {
        var _a3 = r[fn], file = _a3[0], p2 = _a3[1];
        var compression = p2.level == 0 ? 0 : 8;
        var f = strToU8(fn), s = f.length;
        var com = p2.comment, m = com && strToU8(com), ms = m ? m.length : 0;
        var exl = exfl(p2.extra);
        if (s > 65535)
          err2(11);
        if (ms > 65535)
          err2(15);
        var d = compression ? deflateSync(file, p2) : file, l = d.length;
        var c = crc();
        c.p(file);
        files.push(mrg(p2, {
          size: file.length,
          crc: c.d(),
          c: d,
          f,
          m,
          u: s != fn.length || m && com.length != ms,
          o,
          compression
        }));
        var linc = 30 + s + exl + z64es(file.length, l, -1) + l;
        tot += linc + 46 + s + exl + z64es(file.length, l, o) + ms;
        o += linc;
      }
      var out = new u82(tot + zfl(files.length, o)), oe = o, cdl = tot - o;
      for (var i3 = 0; i3 < files.length; ++i3) {
        var f = files[i3];
        out.set(f.c, wzh(out, f.o, f, f.f, f.u, f.c.length, -1));
        o = wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m);
      }
      wzf(out, o, 0, files.length, cdl, oe);
      return out;
    }
    var UnzipPassThrough = /* @__PURE__ */ (function() {
      function UnzipPassThrough2() {
      }
      UnzipPassThrough2.prototype.push = function(chunk, final) {
        this.ondata(null, chunk, final);
      };
      UnzipPassThrough2.compression = 0;
      return UnzipPassThrough2;
    })();
    exports.UnzipPassThrough = UnzipPassThrough;
    var UnzipInflate = /* @__PURE__ */ (function() {
      function UnzipInflate2() {
        var _this = this;
        this.i = new Inflate(function(dat, final) {
          _this.ondata(null, dat, final);
        });
      }
      UnzipInflate2.prototype.push = function(chunk, final) {
        try {
          this.i.push(chunk, final);
        } catch (e) {
          this.ondata(e, null, null);
        }
      };
      UnzipInflate2.compression = 8;
      return UnzipInflate2;
    })();
    exports.UnzipInflate = UnzipInflate;
    var AsyncUnzipInflate = /* @__PURE__ */ (function() {
      function AsyncUnzipInflate2(_, sz) {
        var _this = this;
        if (sz < 32e4) {
          this.i = new Inflate(function(dat, final) {
            _this.ondata(null, dat, final);
          });
        } else {
          this.i = new AsyncInflate(function(err3, dat, final) {
            _this.ondata(err3, dat, final);
          });
          this.terminate = this.i.terminate;
        }
      }
      AsyncUnzipInflate2.prototype.push = function(chunk, final) {
        if (this.i.terminate)
          chunk = slc2(chunk, 0);
        try {
          this.i.push(chunk, final);
        } catch (e) {
          this.ondata(e, null, null);
        }
      };
      AsyncUnzipInflate2.compression = 8;
      return AsyncUnzipInflate2;
    })();
    exports.AsyncUnzipInflate = AsyncUnzipInflate;
    var Unzip = /* @__PURE__ */ (function() {
      function Unzip2(cb) {
        this.onfile = cb;
        this.k = [[]];
        this.o = {
          0: UnzipPassThrough
        };
        this.c = 0;
        this.p = et2;
      }
      Unzip2.prototype.push = function(chunk, final) {
        var _this = this;
        if (!this.onfile)
          err2(5);
        if (!this.p)
          err2(4);
        for (; ; ) {
          if (this.c > 0) {
            var len = Math.min(this.c, chunk.length);
            var toAdd = chunk.subarray(0, len);
            this.c -= len;
            if (this.d)
              this.d.push(toAdd, !this.c);
            else
              this.k[0].push(toAdd);
            chunk = chunk.subarray(len);
            if (!chunk.length)
              break;
          } else {
            var f = 0, i3 = 0, is = void 0, buf = void 0;
            if (!this.p.length)
              buf = chunk;
            else if (!chunk.length)
              buf = this.p;
            else {
              buf = new u82(this.p.length + chunk.length);
              buf.set(this.p), buf.set(chunk, this.p.length);
            }
            var l = buf.length, oc = this.c, add = oc && this.d;
            var _loop_2 = function() {
              var sig = b42(buf, i3);
              if (sig == 67324752) {
                f = 1, is = i3;
                this_1.d = null;
                this_1.c = 0;
                var bf = b22(buf, i3 + 6), cmp_1 = b22(buf, i3 + 8), u = bf & 2048, dd = bf & 8, fnl = b22(buf, i3 + 26), es = b22(buf, i3 + 28);
                if (l > i3 + 30 + fnl + es) {
                  var chks_3 = [];
                  this_1.k[1] = this_1.k[0];
                  this_1.k[0] = chks_3;
                  f = 2;
                  var mtm = rzd2(b42(buf, i3 + 10)), lsc = b42(buf, i3 + 18), lsu = b42(buf, i3 + 22);
                  var fn_1 = dzs2(buf.subarray(i3 + 30, i3 += 30 + fnl), u, this_1.filenameDecoder);
                  var _a3 = z64hs2(buf, i3, es, lsc, lsu, 0), sc_1 = _a3[0], su_1 = _a3[1], z64 = _a3[3];
                  if (dd)
                    sc_1 = -1 - z64;
                  i3 += es;
                  this_1.c = sc_1;
                  var d_1;
                  var file_1 = {
                    name: fn_1,
                    compression: cmp_1,
                    mtime: mtm,
                    start: function() {
                      if (!file_1.ondata)
                        err2(5);
                      if (!sc_1)
                        file_1.ondata(null, et2, true);
                      else {
                        var ctr = _this.o[cmp_1];
                        if (!ctr)
                          file_1.ondata(err2(14, "unknown compression type " + cmp_1, 1), null, null);
                        d_1 = sc_1 < 0 ? new ctr(fn_1) : new ctr(fn_1, sc_1, su_1);
                        d_1.ondata = function(err3, dat3, final2) {
                          file_1.ondata(err3, dat3, final2);
                        };
                        for (var _i = 0, chks_4 = chks_3; _i < chks_4.length; _i++) {
                          var dat2 = chks_4[_i];
                          d_1.push(dat2, false);
                        }
                        if (_this.k[0] == chks_3 && _this.c)
                          _this.d = d_1;
                        else
                          d_1.push(et2, true);
                      }
                    },
                    terminate: function() {
                      if (d_1 && d_1.terminate)
                        d_1.terminate();
                    }
                  };
                  if (sc_1 >= 0)
                    file_1.size = sc_1, file_1.originalSize = su_1;
                  this_1.onfile(file_1);
                }
                return "break";
              } else if (oc) {
                if (sig == 134695760) {
                  is = i3 += 12 + (oc == -2 && 8), f = 3, this_1.c = 0;
                  return "break";
                } else if (sig == 33639248) {
                  is = i3, f = 3, this_1.c = 0;
                  return "break";
                }
              }
            };
            var this_1 = this;
            for (; i3 < l - 4; ++i3) {
              var state_1 = _loop_2();
              if (state_1 === "break")
                break;
            }
            this.p = et2;
            if (oc < 0) {
              var dat = f ? buf.subarray(0, is - 12 - (oc == -2 && 8) - (b42(buf, is - 16) == 134695760 && 4)) : buf.subarray(0, i3);
              if (add)
                add.push(dat, !!f);
              else
                this.k[+(f == 2)].push(dat);
            }
            chunk = buf.subarray(i3);
            if (f < 2) {
              this.p = chunk;
              break;
            }
          }
        }
        if (final) {
          if (this.c)
            err2(13);
          this.p = null;
        }
      };
      Unzip2.prototype.register = function(decoder) {
        this.o[decoder.compression] = decoder;
      };
      return Unzip2;
    })();
    exports.Unzip = Unzip;
    var mt = typeof queueMicrotask == "function" ? queueMicrotask : typeof setTimeout == "function" ? setTimeout : function(fn) {
      fn();
    };
    function unzip(data, opts, cb) {
      if (!cb)
        cb = opts, opts = {};
      if (typeof cb != "function")
        err2(7);
      var term = [];
      var tAll = function() {
        for (var i4 = 0; i4 < term.length; ++i4)
          term[i4]();
      };
      var files = /* @__PURE__ */ Object.create(null);
      var cbd = function(a, b) {
        mt(function() {
          cb(a, b);
        });
      };
      mt(function() {
        cbd = cb;
      });
      var l = data.length;
      var e = l - 22;
      for (; b42(data, e) != 101010256; --e) {
        if (e < 0 || l - e > 65558) {
          cbd(err2(13, 0, 1), null);
          return tAll;
        }
      }
      ;
      var lft = b22(data, e + 8);
      var o = b42(data, e + 16);
      if (b42(data, e - 20) == 117853008) {
        var ze = b82(data, e - 12);
        if (b42(data, ze) == 101075792) {
          lft = b42(data, ze + 32);
          o = b82(data, ze + 48);
        }
      }
      if (lft) {
        var slft_1 = lft;
        var fltr = opts && opts.filter;
        var fnd = opts && opts.filenameDecoder;
        var _loop_3 = function(i4) {
          var fn;
          var cbl = function(e2, d) {
            if (e2) {
              i4 = slft_1;
              tAll();
              cbd(e2, null);
            } else {
              if (d)
                files[fn] = d;
              if (!--lft)
                cbd(null, files);
            }
          };
          try {
            var _a3 = zh2(data, o, fnd), c = _a3[0], mtm = _a3[1], sc_2 = _a3[2], su_2 = _a3[3], tfn = _a3[4], no = _a3[5], ea = _a3[6], off = _a3[7], b_1 = slzh2(data, off);
            fn = tfn;
            o = no;
            if (o > l || b_1 + sc_2 > l || c == 8 && su_2 > sc_2 * 1032)
              err2(13);
            if (!fltr || fltr({
              name: fn,
              compression: c,
              mtime: mtm,
              attrs: ea,
              size: sc_2,
              originalSize: su_2
            })) {
              if (!c)
                cbl(null, slc2(data, b_1, b_1 + sc_2));
              else if (c == 8) {
                if (su_2 < 524288 || sc_2 > 0.8 * su_2)
                  mt(function() {
                    try {
                      cbl(null, inflateSync2(data.subarray(b_1, b_1 + sc_2), { out: new u82(su_2) }));
                    } catch (e2) {
                      cbl(e2, null);
                    }
                  });
                else
                  term.push(inflate(slc2(data, b_1, b_1 + sc_2), { size: su_2, consume: true }, cbl));
              } else
                err2(14, "unknown compression type " + c);
            } else
              cbl(null, null);
          } catch (e2) {
            cbl(e2, null);
          }
          out_i_2 = i4;
        };
        var out_i_2;
        for (var i3 = 0; i3 < slft_1; ++i3) {
          _loop_3(i3);
          i3 = out_i_2;
        }
      } else
        cbd(null, files);
      return tAll;
    }
    function unzipSync2(data, opts) {
      var files = /* @__PURE__ */ Object.create(null);
      var l = data.length;
      var e = l - 22;
      for (; b42(data, e) != 101010256; --e) {
        if (e < 0 || l - e > 65558)
          err2(13);
      }
      ;
      var c = b22(data, e + 8);
      var o = b42(data, e + 16);
      if (b42(data, e - 20) == 117853008) {
        var ze = b82(data, e - 12);
        if (b42(data, ze) == 101075792) {
          c = b42(data, ze + 32);
          o = b82(data, ze + 48);
        }
      }
      if (!c)
        return files;
      var fltr = opts && opts.filter;
      var fnd = opts && opts.filenameDecoder;
      for (var i3 = 0; i3 < c; ++i3) {
        var _a3 = zh2(data, o, fnd), c_1 = _a3[0], mtm = _a3[1], sc = _a3[2], su = _a3[3], fn = _a3[4], no = _a3[5], ea = _a3[6], off = _a3[7], b = slzh2(data, off);
        o = no;
        if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
          err2(13);
        if (!fltr || fltr({
          name: fn,
          compression: c_1,
          mtime: mtm,
          attrs: ea,
          size: sc,
          originalSize: su
        })) {
          if (!c_1)
            files[fn] = slc2(data, b, b + sc);
          else if (c_1 == 8)
            files[fn] = inflateSync2(data.subarray(b, b + sc), { out: new u82(su) });
          else
            err2(14, "unknown compression type " + c_1);
        }
      }
      return files;
    }
  }
});

// node_modules/async/dist/async.js
var require_async = __commonJS({
  "node_modules/async/dist/async.js"(exports, module) {
    (function(global2, factory) {
      typeof exports === "object" && typeof module !== "undefined" ? factory(exports) : typeof define === "function" && define.amd ? define(["exports"], factory) : factory(global2.async = global2.async || {});
    })(exports, (function(exports2) {
      "use strict";
      function slice(arrayLike, start) {
        start = start | 0;
        var newLen = Math.max(arrayLike.length - start, 0);
        var newArr = Array(newLen);
        for (var idx = 0; idx < newLen; idx++) {
          newArr[idx] = arrayLike[start + idx];
        }
        return newArr;
      }
      var apply2 = function(fn) {
        var args = slice(arguments, 1);
        return function() {
          var callArgs = slice(arguments);
          return fn.apply(null, args.concat(callArgs));
        };
      };
      var initialParams = function(fn) {
        return function() {
          var args = slice(arguments);
          var callback = args.pop();
          fn.call(this, args, callback);
        };
      };
      function isObject(value) {
        var type = typeof value;
        return value != null && (type == "object" || type == "function");
      }
      var hasSetImmediate = typeof setImmediate === "function" && setImmediate;
      var hasNextTick = typeof process === "object" && typeof process.nextTick === "function";
      function fallback(fn) {
        setTimeout(fn, 0);
      }
      function wrap(defer) {
        return function(fn) {
          var args = slice(arguments, 1);
          defer(function() {
            fn.apply(null, args);
          });
        };
      }
      var _defer;
      if (hasSetImmediate) {
        _defer = setImmediate;
      } else if (hasNextTick) {
        _defer = process.nextTick;
      } else {
        _defer = fallback;
      }
      var setImmediate$1 = wrap(_defer);
      function asyncify(func) {
        return initialParams(function(args, callback) {
          var result;
          try {
            result = func.apply(this, args);
          } catch (e) {
            return callback(e);
          }
          if (isObject(result) && typeof result.then === "function") {
            result.then(function(value) {
              invokeCallback(callback, null, value);
            }, function(err2) {
              invokeCallback(callback, err2.message ? err2 : new Error(err2));
            });
          } else {
            callback(null, result);
          }
        });
      }
      function invokeCallback(callback, error, value) {
        try {
          callback(error, value);
        } catch (e) {
          setImmediate$1(rethrow, e);
        }
      }
      function rethrow(error) {
        throw error;
      }
      var supportsSymbol = typeof Symbol === "function";
      function isAsync(fn) {
        return supportsSymbol && fn[Symbol.toStringTag] === "AsyncFunction";
      }
      function wrapAsync(asyncFn) {
        return isAsync(asyncFn) ? asyncify(asyncFn) : asyncFn;
      }
      function applyEach$1(eachfn) {
        return function(fns) {
          var args = slice(arguments, 1);
          var go = initialParams(function(args2, callback) {
            var that = this;
            return eachfn(fns, function(fn, cb) {
              wrapAsync(fn).apply(that, args2.concat(cb));
            }, callback);
          });
          if (args.length) {
            return go.apply(this, args);
          } else {
            return go;
          }
        };
      }
      var freeGlobal = typeof global == "object" && global && global.Object === Object && global;
      var freeSelf = typeof self == "object" && self && self.Object === Object && self;
      var root = freeGlobal || freeSelf || Function("return this")();
      var Symbol$1 = root.Symbol;
      var objectProto = Object.prototype;
      var hasOwnProperty = objectProto.hasOwnProperty;
      var nativeObjectToString = objectProto.toString;
      var symToStringTag$1 = Symbol$1 ? Symbol$1.toStringTag : void 0;
      function getRawTag(value) {
        var isOwn = hasOwnProperty.call(value, symToStringTag$1), tag = value[symToStringTag$1];
        try {
          value[symToStringTag$1] = void 0;
          var unmasked = true;
        } catch (e) {
        }
        var result = nativeObjectToString.call(value);
        if (unmasked) {
          if (isOwn) {
            value[symToStringTag$1] = tag;
          } else {
            delete value[symToStringTag$1];
          }
        }
        return result;
      }
      var objectProto$1 = Object.prototype;
      var nativeObjectToString$1 = objectProto$1.toString;
      function objectToString(value) {
        return nativeObjectToString$1.call(value);
      }
      var nullTag = "[object Null]";
      var undefinedTag = "[object Undefined]";
      var symToStringTag = Symbol$1 ? Symbol$1.toStringTag : void 0;
      function baseGetTag(value) {
        if (value == null) {
          return value === void 0 ? undefinedTag : nullTag;
        }
        return symToStringTag && symToStringTag in Object(value) ? getRawTag(value) : objectToString(value);
      }
      var asyncTag = "[object AsyncFunction]";
      var funcTag = "[object Function]";
      var genTag = "[object GeneratorFunction]";
      var proxyTag = "[object Proxy]";
      function isFunction(value) {
        if (!isObject(value)) {
          return false;
        }
        var tag = baseGetTag(value);
        return tag == funcTag || tag == genTag || tag == asyncTag || tag == proxyTag;
      }
      var MAX_SAFE_INTEGER = 9007199254740991;
      function isLength(value) {
        return typeof value == "number" && value > -1 && value % 1 == 0 && value <= MAX_SAFE_INTEGER;
      }
      function isArrayLike(value) {
        return value != null && isLength(value.length) && !isFunction(value);
      }
      var breakLoop = {};
      function noop() {
      }
      function once(fn) {
        return function() {
          if (fn === null) return;
          var callFn = fn;
          fn = null;
          callFn.apply(this, arguments);
        };
      }
      var iteratorSymbol = typeof Symbol === "function" && Symbol.iterator;
      var getIterator = function(coll) {
        return iteratorSymbol && coll[iteratorSymbol] && coll[iteratorSymbol]();
      };
      function baseTimes(n, iteratee) {
        var index2 = -1, result = Array(n);
        while (++index2 < n) {
          result[index2] = iteratee(index2);
        }
        return result;
      }
      function isObjectLike(value) {
        return value != null && typeof value == "object";
      }
      var argsTag = "[object Arguments]";
      function baseIsArguments(value) {
        return isObjectLike(value) && baseGetTag(value) == argsTag;
      }
      var objectProto$3 = Object.prototype;
      var hasOwnProperty$2 = objectProto$3.hasOwnProperty;
      var propertyIsEnumerable = objectProto$3.propertyIsEnumerable;
      var isArguments = baseIsArguments(/* @__PURE__ */ (function() {
        return arguments;
      })()) ? baseIsArguments : function(value) {
        return isObjectLike(value) && hasOwnProperty$2.call(value, "callee") && !propertyIsEnumerable.call(value, "callee");
      };
      var isArray = Array.isArray;
      function stubFalse() {
        return false;
      }
      var freeExports = typeof exports2 == "object" && exports2 && !exports2.nodeType && exports2;
      var freeModule = freeExports && typeof module == "object" && module && !module.nodeType && module;
      var moduleExports = freeModule && freeModule.exports === freeExports;
      var Buffer2 = moduleExports ? root.Buffer : void 0;
      var nativeIsBuffer = Buffer2 ? Buffer2.isBuffer : void 0;
      var isBuffer = nativeIsBuffer || stubFalse;
      var MAX_SAFE_INTEGER$1 = 9007199254740991;
      var reIsUint = /^(?:0|[1-9]\d*)$/;
      function isIndex(value, length) {
        var type = typeof value;
        length = length == null ? MAX_SAFE_INTEGER$1 : length;
        return !!length && (type == "number" || type != "symbol" && reIsUint.test(value)) && (value > -1 && value % 1 == 0 && value < length);
      }
      var argsTag$1 = "[object Arguments]";
      var arrayTag = "[object Array]";
      var boolTag = "[object Boolean]";
      var dateTag = "[object Date]";
      var errorTag = "[object Error]";
      var funcTag$1 = "[object Function]";
      var mapTag = "[object Map]";
      var numberTag = "[object Number]";
      var objectTag = "[object Object]";
      var regexpTag = "[object RegExp]";
      var setTag = "[object Set]";
      var stringTag = "[object String]";
      var weakMapTag = "[object WeakMap]";
      var arrayBufferTag = "[object ArrayBuffer]";
      var dataViewTag = "[object DataView]";
      var float32Tag = "[object Float32Array]";
      var float64Tag = "[object Float64Array]";
      var int8Tag = "[object Int8Array]";
      var int16Tag = "[object Int16Array]";
      var int32Tag = "[object Int32Array]";
      var uint8Tag = "[object Uint8Array]";
      var uint8ClampedTag = "[object Uint8ClampedArray]";
      var uint16Tag = "[object Uint16Array]";
      var uint32Tag = "[object Uint32Array]";
      var typedArrayTags = {};
      typedArrayTags[float32Tag] = typedArrayTags[float64Tag] = typedArrayTags[int8Tag] = typedArrayTags[int16Tag] = typedArrayTags[int32Tag] = typedArrayTags[uint8Tag] = typedArrayTags[uint8ClampedTag] = typedArrayTags[uint16Tag] = typedArrayTags[uint32Tag] = true;
      typedArrayTags[argsTag$1] = typedArrayTags[arrayTag] = typedArrayTags[arrayBufferTag] = typedArrayTags[boolTag] = typedArrayTags[dataViewTag] = typedArrayTags[dateTag] = typedArrayTags[errorTag] = typedArrayTags[funcTag$1] = typedArrayTags[mapTag] = typedArrayTags[numberTag] = typedArrayTags[objectTag] = typedArrayTags[regexpTag] = typedArrayTags[setTag] = typedArrayTags[stringTag] = typedArrayTags[weakMapTag] = false;
      function baseIsTypedArray(value) {
        return isObjectLike(value) && isLength(value.length) && !!typedArrayTags[baseGetTag(value)];
      }
      function baseUnary(func) {
        return function(value) {
          return func(value);
        };
      }
      var freeExports$1 = typeof exports2 == "object" && exports2 && !exports2.nodeType && exports2;
      var freeModule$1 = freeExports$1 && typeof module == "object" && module && !module.nodeType && module;
      var moduleExports$1 = freeModule$1 && freeModule$1.exports === freeExports$1;
      var freeProcess = moduleExports$1 && freeGlobal.process;
      var nodeUtil = (function() {
        try {
          var types = freeModule$1 && freeModule$1.require && freeModule$1.require("util").types;
          if (types) {
            return types;
          }
          return freeProcess && freeProcess.binding && freeProcess.binding("util");
        } catch (e) {
        }
      })();
      var nodeIsTypedArray = nodeUtil && nodeUtil.isTypedArray;
      var isTypedArray = nodeIsTypedArray ? baseUnary(nodeIsTypedArray) : baseIsTypedArray;
      var objectProto$2 = Object.prototype;
      var hasOwnProperty$1 = objectProto$2.hasOwnProperty;
      function arrayLikeKeys(value, inherited) {
        var isArr = isArray(value), isArg = !isArr && isArguments(value), isBuff = !isArr && !isArg && isBuffer(value), isType = !isArr && !isArg && !isBuff && isTypedArray(value), skipIndexes = isArr || isArg || isBuff || isType, result = skipIndexes ? baseTimes(value.length, String) : [], length = result.length;
        for (var key in value) {
          if ((inherited || hasOwnProperty$1.call(value, key)) && !(skipIndexes && // Safari 9 has enumerable `arguments.length` in strict mode.
          (key == "length" || // Node.js 0.10 has enumerable non-index properties on buffers.
          isBuff && (key == "offset" || key == "parent") || // PhantomJS 2 has enumerable non-index properties on typed arrays.
          isType && (key == "buffer" || key == "byteLength" || key == "byteOffset") || // Skip index properties.
          isIndex(key, length)))) {
            result.push(key);
          }
        }
        return result;
      }
      var objectProto$5 = Object.prototype;
      function isPrototype(value) {
        var Ctor = value && value.constructor, proto = typeof Ctor == "function" && Ctor.prototype || objectProto$5;
        return value === proto;
      }
      function overArg(func, transform2) {
        return function(arg) {
          return func(transform2(arg));
        };
      }
      var nativeKeys = overArg(Object.keys, Object);
      var objectProto$4 = Object.prototype;
      var hasOwnProperty$3 = objectProto$4.hasOwnProperty;
      function baseKeys(object) {
        if (!isPrototype(object)) {
          return nativeKeys(object);
        }
        var result = [];
        for (var key in Object(object)) {
          if (hasOwnProperty$3.call(object, key) && key != "constructor") {
            result.push(key);
          }
        }
        return result;
      }
      function keys(object) {
        return isArrayLike(object) ? arrayLikeKeys(object) : baseKeys(object);
      }
      function createArrayIterator(coll) {
        var i2 = -1;
        var len = coll.length;
        return function next() {
          return ++i2 < len ? { value: coll[i2], key: i2 } : null;
        };
      }
      function createES2015Iterator(iterator2) {
        var i2 = -1;
        return function next() {
          var item = iterator2.next();
          if (item.done)
            return null;
          i2++;
          return { value: item.value, key: i2 };
        };
      }
      function createObjectIterator(obj) {
        var okeys = keys(obj);
        var i2 = -1;
        var len = okeys.length;
        return function next() {
          var key = okeys[++i2];
          if (key === "__proto__") {
            return next();
          }
          return i2 < len ? { value: obj[key], key } : null;
        };
      }
      function iterator(coll) {
        if (isArrayLike(coll)) {
          return createArrayIterator(coll);
        }
        var iterator2 = getIterator(coll);
        return iterator2 ? createES2015Iterator(iterator2) : createObjectIterator(coll);
      }
      function onlyOnce(fn) {
        return function() {
          if (fn === null) throw new Error("Callback was already called.");
          var callFn = fn;
          fn = null;
          callFn.apply(this, arguments);
        };
      }
      function _eachOfLimit(limit) {
        return function(obj, iteratee, callback) {
          callback = once(callback || noop);
          if (limit <= 0 || !obj) {
            return callback(null);
          }
          var nextElem = iterator(obj);
          var done = false;
          var running = 0;
          var looping = false;
          function iterateeCallback(err2, value) {
            running -= 1;
            if (err2) {
              done = true;
              callback(err2);
            } else if (value === breakLoop || done && running <= 0) {
              done = true;
              return callback(null);
            } else if (!looping) {
              replenish();
            }
          }
          function replenish() {
            looping = true;
            while (running < limit && !done) {
              var elem = nextElem();
              if (elem === null) {
                done = true;
                if (running <= 0) {
                  callback(null);
                }
                return;
              }
              running += 1;
              iteratee(elem.value, elem.key, onlyOnce(iterateeCallback));
            }
            looping = false;
          }
          replenish();
        };
      }
      function eachOfLimit(coll, limit, iteratee, callback) {
        _eachOfLimit(limit)(coll, wrapAsync(iteratee), callback);
      }
      function doLimit(fn, limit) {
        return function(iterable, iteratee, callback) {
          return fn(iterable, limit, iteratee, callback);
        };
      }
      function eachOfArrayLike(coll, iteratee, callback) {
        callback = once(callback || noop);
        var index2 = 0, completed = 0, length = coll.length;
        if (length === 0) {
          callback(null);
        }
        function iteratorCallback(err2, value) {
          if (err2) {
            callback(err2);
          } else if (++completed === length || value === breakLoop) {
            callback(null);
          }
        }
        for (; index2 < length; index2++) {
          iteratee(coll[index2], index2, onlyOnce(iteratorCallback));
        }
      }
      var eachOfGeneric = doLimit(eachOfLimit, Infinity);
      var eachOf = function(coll, iteratee, callback) {
        var eachOfImplementation = isArrayLike(coll) ? eachOfArrayLike : eachOfGeneric;
        eachOfImplementation(coll, wrapAsync(iteratee), callback);
      };
      function doParallel(fn) {
        return function(obj, iteratee, callback) {
          return fn(eachOf, obj, wrapAsync(iteratee), callback);
        };
      }
      function _asyncMap(eachfn, arr, iteratee, callback) {
        callback = callback || noop;
        arr = arr || [];
        var results = [];
        var counter = 0;
        var _iteratee = wrapAsync(iteratee);
        eachfn(arr, function(value, _, callback2) {
          var index2 = counter++;
          _iteratee(value, function(err2, v) {
            results[index2] = v;
            callback2(err2);
          });
        }, function(err2) {
          callback(err2, results);
        });
      }
      var map = doParallel(_asyncMap);
      var applyEach = applyEach$1(map);
      function doParallelLimit(fn) {
        return function(obj, limit, iteratee, callback) {
          return fn(_eachOfLimit(limit), obj, wrapAsync(iteratee), callback);
        };
      }
      var mapLimit = doParallelLimit(_asyncMap);
      var mapSeries = doLimit(mapLimit, 1);
      var applyEachSeries = applyEach$1(mapSeries);
      function arrayEach(array, iteratee) {
        var index2 = -1, length = array == null ? 0 : array.length;
        while (++index2 < length) {
          if (iteratee(array[index2], index2, array) === false) {
            break;
          }
        }
        return array;
      }
      function createBaseFor(fromRight) {
        return function(object, iteratee, keysFunc) {
          var index2 = -1, iterable = Object(object), props = keysFunc(object), length = props.length;
          while (length--) {
            var key = props[fromRight ? length : ++index2];
            if (iteratee(iterable[key], key, iterable) === false) {
              break;
            }
          }
          return object;
        };
      }
      var baseFor = createBaseFor();
      function baseForOwn(object, iteratee) {
        return object && baseFor(object, iteratee, keys);
      }
      function baseFindIndex(array, predicate, fromIndex, fromRight) {
        var length = array.length, index2 = fromIndex + (fromRight ? 1 : -1);
        while (fromRight ? index2-- : ++index2 < length) {
          if (predicate(array[index2], index2, array)) {
            return index2;
          }
        }
        return -1;
      }
      function baseIsNaN(value) {
        return value !== value;
      }
      function strictIndexOf(array, value, fromIndex) {
        var index2 = fromIndex - 1, length = array.length;
        while (++index2 < length) {
          if (array[index2] === value) {
            return index2;
          }
        }
        return -1;
      }
      function baseIndexOf(array, value, fromIndex) {
        return value === value ? strictIndexOf(array, value, fromIndex) : baseFindIndex(array, baseIsNaN, fromIndex);
      }
      var auto = function(tasks, concurrency, callback) {
        if (typeof concurrency === "function") {
          callback = concurrency;
          concurrency = null;
        }
        callback = once(callback || noop);
        var keys$$1 = keys(tasks);
        var numTasks = keys$$1.length;
        if (!numTasks) {
          return callback(null);
        }
        if (!concurrency) {
          concurrency = numTasks;
        }
        var results = {};
        var runningTasks = 0;
        var hasError = false;
        var listeners = /* @__PURE__ */ Object.create(null);
        var readyTasks = [];
        var readyToCheck = [];
        var uncheckedDependencies = {};
        baseForOwn(tasks, function(task, key) {
          if (!isArray(task)) {
            enqueueTask(key, [task]);
            readyToCheck.push(key);
            return;
          }
          var dependencies = task.slice(0, task.length - 1);
          var remainingDependencies = dependencies.length;
          if (remainingDependencies === 0) {
            enqueueTask(key, task);
            readyToCheck.push(key);
            return;
          }
          uncheckedDependencies[key] = remainingDependencies;
          arrayEach(dependencies, function(dependencyName) {
            if (!tasks[dependencyName]) {
              throw new Error("async.auto task `" + key + "` has a non-existent dependency `" + dependencyName + "` in " + dependencies.join(", "));
            }
            addListener(dependencyName, function() {
              remainingDependencies--;
              if (remainingDependencies === 0) {
                enqueueTask(key, task);
              }
            });
          });
        });
        checkForDeadlocks();
        processQueue();
        function enqueueTask(key, task) {
          readyTasks.push(function() {
            runTask(key, task);
          });
        }
        function processQueue() {
          if (readyTasks.length === 0 && runningTasks === 0) {
            return callback(null, results);
          }
          while (readyTasks.length && runningTasks < concurrency) {
            var run2 = readyTasks.shift();
            run2();
          }
        }
        function addListener(taskName, fn) {
          var taskListeners = listeners[taskName];
          if (!taskListeners) {
            taskListeners = listeners[taskName] = [];
          }
          taskListeners.push(fn);
        }
        function taskComplete(taskName) {
          var taskListeners = listeners[taskName] || [];
          arrayEach(taskListeners, function(fn) {
            fn();
          });
          processQueue();
        }
        function runTask(key, task) {
          if (hasError) return;
          var taskCallback = onlyOnce(function(err2, result) {
            runningTasks--;
            if (arguments.length > 2) {
              result = slice(arguments, 1);
            }
            if (err2) {
              var safeResults = {};
              baseForOwn(results, function(val, rkey) {
                safeResults[rkey] = val;
              });
              safeResults[key] = result;
              hasError = true;
              listeners = /* @__PURE__ */ Object.create(null);
              callback(err2, safeResults);
            } else {
              results[key] = result;
              taskComplete(key);
            }
          });
          runningTasks++;
          var taskFn = wrapAsync(task[task.length - 1]);
          if (task.length > 1) {
            taskFn(results, taskCallback);
          } else {
            taskFn(taskCallback);
          }
        }
        function checkForDeadlocks() {
          var currentTask;
          var counter = 0;
          while (readyToCheck.length) {
            currentTask = readyToCheck.pop();
            counter++;
            arrayEach(getDependents(currentTask), function(dependent) {
              if (--uncheckedDependencies[dependent] === 0) {
                readyToCheck.push(dependent);
              }
            });
          }
          if (counter !== numTasks) {
            throw new Error(
              "async.auto cannot execute tasks due to a recursive dependency"
            );
          }
        }
        function getDependents(taskName) {
          var result = [];
          baseForOwn(tasks, function(task, key) {
            if (isArray(task) && baseIndexOf(task, taskName, 0) >= 0) {
              result.push(key);
            }
          });
          return result;
        }
      };
      function arrayMap(array, iteratee) {
        var index2 = -1, length = array == null ? 0 : array.length, result = Array(length);
        while (++index2 < length) {
          result[index2] = iteratee(array[index2], index2, array);
        }
        return result;
      }
      var symbolTag = "[object Symbol]";
      function isSymbol(value) {
        return typeof value == "symbol" || isObjectLike(value) && baseGetTag(value) == symbolTag;
      }
      var INFINITY = 1 / 0;
      var symbolProto = Symbol$1 ? Symbol$1.prototype : void 0;
      var symbolToString = symbolProto ? symbolProto.toString : void 0;
      function baseToString(value) {
        if (typeof value == "string") {
          return value;
        }
        if (isArray(value)) {
          return arrayMap(value, baseToString) + "";
        }
        if (isSymbol(value)) {
          return symbolToString ? symbolToString.call(value) : "";
        }
        var result = value + "";
        return result == "0" && 1 / value == -INFINITY ? "-0" : result;
      }
      function baseSlice(array, start, end) {
        var index2 = -1, length = array.length;
        if (start < 0) {
          start = -start > length ? 0 : length + start;
        }
        end = end > length ? length : end;
        if (end < 0) {
          end += length;
        }
        length = start > end ? 0 : end - start >>> 0;
        start >>>= 0;
        var result = Array(length);
        while (++index2 < length) {
          result[index2] = array[index2 + start];
        }
        return result;
      }
      function castSlice(array, start, end) {
        var length = array.length;
        end = end === void 0 ? length : end;
        return !start && end >= length ? array : baseSlice(array, start, end);
      }
      function charsEndIndex(strSymbols, chrSymbols) {
        var index2 = strSymbols.length;
        while (index2-- && baseIndexOf(chrSymbols, strSymbols[index2], 0) > -1) {
        }
        return index2;
      }
      function charsStartIndex(strSymbols, chrSymbols) {
        var index2 = -1, length = strSymbols.length;
        while (++index2 < length && baseIndexOf(chrSymbols, strSymbols[index2], 0) > -1) {
        }
        return index2;
      }
      function asciiToArray(string) {
        return string.split("");
      }
      var rsAstralRange = "\\ud800-\\udfff";
      var rsComboMarksRange = "\\u0300-\\u036f";
      var reComboHalfMarksRange = "\\ufe20-\\ufe2f";
      var rsComboSymbolsRange = "\\u20d0-\\u20ff";
      var rsComboRange = rsComboMarksRange + reComboHalfMarksRange + rsComboSymbolsRange;
      var rsVarRange = "\\ufe0e\\ufe0f";
      var rsZWJ = "\\u200d";
      var reHasUnicode = RegExp("[" + rsZWJ + rsAstralRange + rsComboRange + rsVarRange + "]");
      function hasUnicode(string) {
        return reHasUnicode.test(string);
      }
      var rsAstralRange$1 = "\\ud800-\\udfff";
      var rsComboMarksRange$1 = "\\u0300-\\u036f";
      var reComboHalfMarksRange$1 = "\\ufe20-\\ufe2f";
      var rsComboSymbolsRange$1 = "\\u20d0-\\u20ff";
      var rsComboRange$1 = rsComboMarksRange$1 + reComboHalfMarksRange$1 + rsComboSymbolsRange$1;
      var rsVarRange$1 = "\\ufe0e\\ufe0f";
      var rsAstral = "[" + rsAstralRange$1 + "]";
      var rsCombo = "[" + rsComboRange$1 + "]";
      var rsFitz = "\\ud83c[\\udffb-\\udfff]";
      var rsModifier = "(?:" + rsCombo + "|" + rsFitz + ")";
      var rsNonAstral = "[^" + rsAstralRange$1 + "]";
      var rsRegional = "(?:\\ud83c[\\udde6-\\uddff]){2}";
      var rsSurrPair = "[\\ud800-\\udbff][\\udc00-\\udfff]";
      var rsZWJ$1 = "\\u200d";
      var reOptMod = rsModifier + "?";
      var rsOptVar = "[" + rsVarRange$1 + "]?";
      var rsOptJoin = "(?:" + rsZWJ$1 + "(?:" + [rsNonAstral, rsRegional, rsSurrPair].join("|") + ")" + rsOptVar + reOptMod + ")*";
      var rsSeq = rsOptVar + reOptMod + rsOptJoin;
      var rsSymbol = "(?:" + [rsNonAstral + rsCombo + "?", rsCombo, rsRegional, rsSurrPair, rsAstral].join("|") + ")";
      var reUnicode = RegExp(rsFitz + "(?=" + rsFitz + ")|" + rsSymbol + rsSeq, "g");
      function unicodeToArray(string) {
        return string.match(reUnicode) || [];
      }
      function stringToArray(string) {
        return hasUnicode(string) ? unicodeToArray(string) : asciiToArray(string);
      }
      function toString(value) {
        return value == null ? "" : baseToString(value);
      }
      var reTrim = /^\s+|\s+$/g;
      function trim(string, chars, guard) {
        string = toString(string);
        if (string && (guard || chars === void 0)) {
          return string.replace(reTrim, "");
        }
        if (!string || !(chars = baseToString(chars))) {
          return string;
        }
        var strSymbols = stringToArray(string), chrSymbols = stringToArray(chars), start = charsStartIndex(strSymbols, chrSymbols), end = charsEndIndex(strSymbols, chrSymbols) + 1;
        return castSlice(strSymbols, start, end).join("");
      }
      var FN_ARGS = /^(?:async\s+)?(function)?\s*[^\(]*\(\s*([^\)]*)\)/m;
      var FN_ARG_SPLIT = /,/;
      var FN_ARG = /(=.+)?(\s*)$/;
      var STRIP_COMMENTS = /((\/\/.*$)|(\/\*[\s\S]*?\*\/))/mg;
      function parseParams(func) {
        func = func.toString().replace(STRIP_COMMENTS, "");
        func = func.match(FN_ARGS)[2].replace(" ", "");
        func = func ? func.split(FN_ARG_SPLIT) : [];
        func = func.map(function(arg) {
          return trim(arg.replace(FN_ARG, ""));
        });
        return func;
      }
      function autoInject(tasks, callback) {
        var newTasks = {};
        baseForOwn(tasks, function(taskFn, key) {
          var params;
          var fnIsAsync = isAsync(taskFn);
          var hasNoDeps = !fnIsAsync && taskFn.length === 1 || fnIsAsync && taskFn.length === 0;
          if (isArray(taskFn)) {
            params = taskFn.slice(0, -1);
            taskFn = taskFn[taskFn.length - 1];
            newTasks[key] = params.concat(params.length > 0 ? newTask : taskFn);
          } else if (hasNoDeps) {
            newTasks[key] = taskFn;
          } else {
            params = parseParams(taskFn);
            if (taskFn.length === 0 && !fnIsAsync && params.length === 0) {
              throw new Error("autoInject task functions require explicit parameters.");
            }
            if (!fnIsAsync) params.pop();
            newTasks[key] = params.concat(newTask);
          }
          function newTask(results, taskCb) {
            var newArgs = arrayMap(params, function(name) {
              return results[name];
            });
            newArgs.push(taskCb);
            wrapAsync(taskFn).apply(null, newArgs);
          }
        });
        auto(newTasks, callback);
      }
      function DLL() {
        this.head = this.tail = null;
        this.length = 0;
      }
      function setInitial(dll, node) {
        dll.length = 1;
        dll.head = dll.tail = node;
      }
      DLL.prototype.removeLink = function(node) {
        if (node.prev) node.prev.next = node.next;
        else this.head = node.next;
        if (node.next) node.next.prev = node.prev;
        else this.tail = node.prev;
        node.prev = node.next = null;
        this.length -= 1;
        return node;
      };
      DLL.prototype.empty = function() {
        while (this.head) this.shift();
        return this;
      };
      DLL.prototype.insertAfter = function(node, newNode) {
        newNode.prev = node;
        newNode.next = node.next;
        if (node.next) node.next.prev = newNode;
        else this.tail = newNode;
        node.next = newNode;
        this.length += 1;
      };
      DLL.prototype.insertBefore = function(node, newNode) {
        newNode.prev = node.prev;
        newNode.next = node;
        if (node.prev) node.prev.next = newNode;
        else this.head = newNode;
        node.prev = newNode;
        this.length += 1;
      };
      DLL.prototype.unshift = function(node) {
        if (this.head) this.insertBefore(this.head, node);
        else setInitial(this, node);
      };
      DLL.prototype.push = function(node) {
        if (this.tail) this.insertAfter(this.tail, node);
        else setInitial(this, node);
      };
      DLL.prototype.shift = function() {
        return this.head && this.removeLink(this.head);
      };
      DLL.prototype.pop = function() {
        return this.tail && this.removeLink(this.tail);
      };
      DLL.prototype.toArray = function() {
        var arr = Array(this.length);
        var curr = this.head;
        for (var idx = 0; idx < this.length; idx++) {
          arr[idx] = curr.data;
          curr = curr.next;
        }
        return arr;
      };
      DLL.prototype.remove = function(testFn) {
        var curr = this.head;
        while (!!curr) {
          var next = curr.next;
          if (testFn(curr)) {
            this.removeLink(curr);
          }
          curr = next;
        }
        return this;
      };
      function queue(worker, concurrency, payload) {
        if (concurrency == null) {
          concurrency = 1;
        } else if (concurrency === 0) {
          throw new Error("Concurrency must not be zero");
        }
        var _worker = wrapAsync(worker);
        var numRunning = 0;
        var workersList = [];
        var processingScheduled = false;
        function _insert(data, insertAtFront, callback) {
          if (callback != null && typeof callback !== "function") {
            throw new Error("task callback must be a function");
          }
          q.started = true;
          if (!isArray(data)) {
            data = [data];
          }
          if (data.length === 0 && q.idle()) {
            return setImmediate$1(function() {
              q.drain();
            });
          }
          for (var i2 = 0, l = data.length; i2 < l; i2++) {
            var item = {
              data: data[i2],
              callback: callback || noop
            };
            if (insertAtFront) {
              q._tasks.unshift(item);
            } else {
              q._tasks.push(item);
            }
          }
          if (!processingScheduled) {
            processingScheduled = true;
            setImmediate$1(function() {
              processingScheduled = false;
              q.process();
            });
          }
        }
        function _next(tasks) {
          return function(err2) {
            numRunning -= 1;
            for (var i2 = 0, l = tasks.length; i2 < l; i2++) {
              var task = tasks[i2];
              var index2 = baseIndexOf(workersList, task, 0);
              if (index2 === 0) {
                workersList.shift();
              } else if (index2 > 0) {
                workersList.splice(index2, 1);
              }
              task.callback.apply(task, arguments);
              if (err2 != null) {
                q.error(err2, task.data);
              }
            }
            if (numRunning <= q.concurrency - q.buffer) {
              q.unsaturated();
            }
            if (q.idle()) {
              q.drain();
            }
            q.process();
          };
        }
        var isProcessing = false;
        var q = {
          _tasks: new DLL(),
          concurrency,
          payload,
          saturated: noop,
          unsaturated: noop,
          buffer: concurrency / 4,
          empty: noop,
          drain: noop,
          error: noop,
          started: false,
          paused: false,
          push: function(data, callback) {
            _insert(data, false, callback);
          },
          kill: function() {
            q.drain = noop;
            q._tasks.empty();
          },
          unshift: function(data, callback) {
            _insert(data, true, callback);
          },
          remove: function(testFn) {
            q._tasks.remove(testFn);
          },
          process: function() {
            if (isProcessing) {
              return;
            }
            isProcessing = true;
            while (!q.paused && numRunning < q.concurrency && q._tasks.length) {
              var tasks = [], data = [];
              var l = q._tasks.length;
              if (q.payload) l = Math.min(l, q.payload);
              for (var i2 = 0; i2 < l; i2++) {
                var node = q._tasks.shift();
                tasks.push(node);
                workersList.push(node);
                data.push(node.data);
              }
              numRunning += 1;
              if (q._tasks.length === 0) {
                q.empty();
              }
              if (numRunning === q.concurrency) {
                q.saturated();
              }
              var cb = onlyOnce(_next(tasks));
              _worker(data, cb);
            }
            isProcessing = false;
          },
          length: function() {
            return q._tasks.length;
          },
          running: function() {
            return numRunning;
          },
          workersList: function() {
            return workersList;
          },
          idle: function() {
            return q._tasks.length + numRunning === 0;
          },
          pause: function() {
            q.paused = true;
          },
          resume: function() {
            if (q.paused === false) {
              return;
            }
            q.paused = false;
            setImmediate$1(q.process);
          }
        };
        return q;
      }
      function cargo(worker, payload) {
        return queue(worker, 1, payload);
      }
      var eachOfSeries = doLimit(eachOfLimit, 1);
      function reduce(coll, memo, iteratee, callback) {
        callback = once(callback || noop);
        var _iteratee = wrapAsync(iteratee);
        eachOfSeries(coll, function(x2, i2, callback2) {
          _iteratee(memo, x2, function(err2, v) {
            memo = v;
            callback2(err2);
          });
        }, function(err2) {
          callback(err2, memo);
        });
      }
      function seq() {
        var _functions = arrayMap(arguments, wrapAsync);
        return function() {
          var args = slice(arguments);
          var that = this;
          var cb = args[args.length - 1];
          if (typeof cb == "function") {
            args.pop();
          } else {
            cb = noop;
          }
          reduce(
            _functions,
            args,
            function(newargs, fn, cb2) {
              fn.apply(that, newargs.concat(function(err2) {
                var nextargs = slice(arguments, 1);
                cb2(err2, nextargs);
              }));
            },
            function(err2, results) {
              cb.apply(that, [err2].concat(results));
            }
          );
        };
      }
      var compose = function() {
        return seq.apply(null, slice(arguments).reverse());
      };
      var _concat = Array.prototype.concat;
      var concatLimit = function(coll, limit, iteratee, callback) {
        callback = callback || noop;
        var _iteratee = wrapAsync(iteratee);
        mapLimit(coll, limit, function(val, callback2) {
          _iteratee(val, function(err2) {
            if (err2) return callback2(err2);
            return callback2(null, slice(arguments, 1));
          });
        }, function(err2, mapResults) {
          var result = [];
          for (var i2 = 0; i2 < mapResults.length; i2++) {
            if (mapResults[i2]) {
              result = _concat.apply(result, mapResults[i2]);
            }
          }
          return callback(err2, result);
        });
      };
      var concat = doLimit(concatLimit, Infinity);
      var concatSeries = doLimit(concatLimit, 1);
      var constant = function() {
        var values = slice(arguments);
        var args = [null].concat(values);
        return function() {
          var callback = arguments[arguments.length - 1];
          return callback.apply(this, args);
        };
      };
      function identity(value) {
        return value;
      }
      function _createTester(check, getResult) {
        return function(eachfn, arr, iteratee, cb) {
          cb = cb || noop;
          var testPassed = false;
          var testResult;
          eachfn(arr, function(value, _, callback) {
            iteratee(value, function(err2, result) {
              if (err2) {
                callback(err2);
              } else if (check(result) && !testResult) {
                testPassed = true;
                testResult = getResult(true, value);
                callback(null, breakLoop);
              } else {
                callback();
              }
            });
          }, function(err2) {
            if (err2) {
              cb(err2);
            } else {
              cb(null, testPassed ? testResult : getResult(false));
            }
          });
        };
      }
      function _findGetResult(v, x2) {
        return x2;
      }
      var detect = doParallel(_createTester(identity, _findGetResult));
      var detectLimit = doParallelLimit(_createTester(identity, _findGetResult));
      var detectSeries = doLimit(detectLimit, 1);
      function consoleFunc(name) {
        return function(fn) {
          var args = slice(arguments, 1);
          args.push(function(err2) {
            var args2 = slice(arguments, 1);
            if (typeof console === "object") {
              if (err2) {
                if (console.error) {
                  console.error(err2);
                }
              } else if (console[name]) {
                arrayEach(args2, function(x2) {
                  console[name](x2);
                });
              }
            }
          });
          wrapAsync(fn).apply(null, args);
        };
      }
      var dir = consoleFunc("dir");
      function doDuring(fn, test, callback) {
        callback = onlyOnce(callback || noop);
        var _fn = wrapAsync(fn);
        var _test = wrapAsync(test);
        function next(err2) {
          if (err2) return callback(err2);
          var args = slice(arguments, 1);
          args.push(check);
          _test.apply(this, args);
        }
        function check(err2, truth) {
          if (err2) return callback(err2);
          if (!truth) return callback(null);
          _fn(next);
        }
        check(null, true);
      }
      function doWhilst(iteratee, test, callback) {
        callback = onlyOnce(callback || noop);
        var _iteratee = wrapAsync(iteratee);
        var next = function(err2) {
          if (err2) return callback(err2);
          var args = slice(arguments, 1);
          if (test.apply(this, args)) return _iteratee(next);
          callback.apply(null, [null].concat(args));
        };
        _iteratee(next);
      }
      function doUntil(iteratee, test, callback) {
        doWhilst(iteratee, function() {
          return !test.apply(this, arguments);
        }, callback);
      }
      function during(test, fn, callback) {
        callback = onlyOnce(callback || noop);
        var _fn = wrapAsync(fn);
        var _test = wrapAsync(test);
        function next(err2) {
          if (err2) return callback(err2);
          _test(check);
        }
        function check(err2, truth) {
          if (err2) return callback(err2);
          if (!truth) return callback(null);
          _fn(next);
        }
        _test(check);
      }
      function _withoutIndex(iteratee) {
        return function(value, index2, callback) {
          return iteratee(value, callback);
        };
      }
      function eachLimit(coll, iteratee, callback) {
        eachOf(coll, _withoutIndex(wrapAsync(iteratee)), callback);
      }
      function eachLimit$1(coll, limit, iteratee, callback) {
        _eachOfLimit(limit)(coll, _withoutIndex(wrapAsync(iteratee)), callback);
      }
      var eachSeries = doLimit(eachLimit$1, 1);
      function ensureAsync(fn) {
        if (isAsync(fn)) return fn;
        return initialParams(function(args, callback) {
          var sync = true;
          args.push(function() {
            var innerArgs = arguments;
            if (sync) {
              setImmediate$1(function() {
                callback.apply(null, innerArgs);
              });
            } else {
              callback.apply(null, innerArgs);
            }
          });
          fn.apply(this, args);
          sync = false;
        });
      }
      function notId(v) {
        return !v;
      }
      var every = doParallel(_createTester(notId, notId));
      var everyLimit = doParallelLimit(_createTester(notId, notId));
      var everySeries = doLimit(everyLimit, 1);
      function baseProperty(key) {
        return function(object) {
          return object == null ? void 0 : object[key];
        };
      }
      function filterArray(eachfn, arr, iteratee, callback) {
        var truthValues = new Array(arr.length);
        eachfn(arr, function(x2, index2, callback2) {
          iteratee(x2, function(err2, v) {
            truthValues[index2] = !!v;
            callback2(err2);
          });
        }, function(err2) {
          if (err2) return callback(err2);
          var results = [];
          for (var i2 = 0; i2 < arr.length; i2++) {
            if (truthValues[i2]) results.push(arr[i2]);
          }
          callback(null, results);
        });
      }
      function filterGeneric(eachfn, coll, iteratee, callback) {
        var results = [];
        eachfn(coll, function(x2, index2, callback2) {
          iteratee(x2, function(err2, v) {
            if (err2) {
              callback2(err2);
            } else {
              if (v) {
                results.push({ index: index2, value: x2 });
              }
              callback2();
            }
          });
        }, function(err2) {
          if (err2) {
            callback(err2);
          } else {
            callback(null, arrayMap(results.sort(function(a, b) {
              return a.index - b.index;
            }), baseProperty("value")));
          }
        });
      }
      function _filter(eachfn, coll, iteratee, callback) {
        var filter2 = isArrayLike(coll) ? filterArray : filterGeneric;
        filter2(eachfn, coll, wrapAsync(iteratee), callback || noop);
      }
      var filter = doParallel(_filter);
      var filterLimit = doParallelLimit(_filter);
      var filterSeries = doLimit(filterLimit, 1);
      function forever(fn, errback) {
        var done = onlyOnce(errback || noop);
        var task = wrapAsync(ensureAsync(fn));
        function next(err2) {
          if (err2) return done(err2);
          task(next);
        }
        next();
      }
      var groupByLimit = function(coll, limit, iteratee, callback) {
        callback = callback || noop;
        var _iteratee = wrapAsync(iteratee);
        mapLimit(coll, limit, function(val, callback2) {
          _iteratee(val, function(err2, key) {
            if (err2) return callback2(err2);
            return callback2(null, { key, val });
          });
        }, function(err2, mapResults) {
          var result = {};
          var hasOwnProperty2 = Object.prototype.hasOwnProperty;
          for (var i2 = 0; i2 < mapResults.length; i2++) {
            if (mapResults[i2]) {
              var key = mapResults[i2].key;
              var val = mapResults[i2].val;
              if (hasOwnProperty2.call(result, key)) {
                result[key].push(val);
              } else {
                result[key] = [val];
              }
            }
          }
          return callback(err2, result);
        });
      };
      var groupBy = doLimit(groupByLimit, Infinity);
      var groupBySeries = doLimit(groupByLimit, 1);
      var log = consoleFunc("log");
      function mapValuesLimit(obj, limit, iteratee, callback) {
        callback = once(callback || noop);
        var newObj = {};
        var _iteratee = wrapAsync(iteratee);
        eachOfLimit(obj, limit, function(val, key, next) {
          _iteratee(val, key, function(err2, result) {
            if (err2) return next(err2);
            newObj[key] = result;
            next();
          });
        }, function(err2) {
          callback(err2, newObj);
        });
      }
      var mapValues = doLimit(mapValuesLimit, Infinity);
      var mapValuesSeries = doLimit(mapValuesLimit, 1);
      function has(obj, key) {
        return key in obj;
      }
      function memoize(fn, hasher) {
        var memo = /* @__PURE__ */ Object.create(null);
        var queues = /* @__PURE__ */ Object.create(null);
        hasher = hasher || identity;
        var _fn = wrapAsync(fn);
        var memoized = initialParams(function memoized2(args, callback) {
          var key = hasher.apply(null, args);
          if (has(memo, key)) {
            setImmediate$1(function() {
              callback.apply(null, memo[key]);
            });
          } else if (has(queues, key)) {
            queues[key].push(callback);
          } else {
            queues[key] = [callback];
            _fn.apply(null, args.concat(function() {
              var args2 = slice(arguments);
              memo[key] = args2;
              var q = queues[key];
              delete queues[key];
              for (var i2 = 0, l = q.length; i2 < l; i2++) {
                q[i2].apply(null, args2);
              }
            }));
          }
        });
        memoized.memo = memo;
        memoized.unmemoized = fn;
        return memoized;
      }
      var _defer$1;
      if (hasNextTick) {
        _defer$1 = process.nextTick;
      } else if (hasSetImmediate) {
        _defer$1 = setImmediate;
      } else {
        _defer$1 = fallback;
      }
      var nextTick = wrap(_defer$1);
      function _parallel(eachfn, tasks, callback) {
        callback = callback || noop;
        var results = isArrayLike(tasks) ? [] : {};
        eachfn(tasks, function(task, key, callback2) {
          wrapAsync(task)(function(err2, result) {
            if (arguments.length > 2) {
              result = slice(arguments, 1);
            }
            results[key] = result;
            callback2(err2);
          });
        }, function(err2) {
          callback(err2, results);
        });
      }
      function parallelLimit(tasks, callback) {
        _parallel(eachOf, tasks, callback);
      }
      function parallelLimit$1(tasks, limit, callback) {
        _parallel(_eachOfLimit(limit), tasks, callback);
      }
      var queue$1 = function(worker, concurrency) {
        var _worker = wrapAsync(worker);
        return queue(function(items, cb) {
          _worker(items[0], cb);
        }, concurrency, 1);
      };
      var priorityQueue = function(worker, concurrency) {
        var q = queue$1(worker, concurrency);
        q.push = function(data, priority, callback) {
          if (callback == null) callback = noop;
          if (typeof callback !== "function") {
            throw new Error("task callback must be a function");
          }
          q.started = true;
          if (!isArray(data)) {
            data = [data];
          }
          if (data.length === 0) {
            return setImmediate$1(function() {
              q.drain();
            });
          }
          priority = priority || 0;
          var nextNode = q._tasks.head;
          while (nextNode && priority >= nextNode.priority) {
            nextNode = nextNode.next;
          }
          for (var i2 = 0, l = data.length; i2 < l; i2++) {
            var item = {
              data: data[i2],
              priority,
              callback
            };
            if (nextNode) {
              q._tasks.insertBefore(nextNode, item);
            } else {
              q._tasks.push(item);
            }
          }
          setImmediate$1(q.process);
        };
        delete q.unshift;
        return q;
      };
      function race(tasks, callback) {
        callback = once(callback || noop);
        if (!isArray(tasks)) return callback(new TypeError("First argument to race must be an array of functions"));
        if (!tasks.length) return callback();
        for (var i2 = 0, l = tasks.length; i2 < l; i2++) {
          wrapAsync(tasks[i2])(callback);
        }
      }
      function reduceRight(array, memo, iteratee, callback) {
        var reversed = slice(array).reverse();
        reduce(reversed, memo, iteratee, callback);
      }
      function reflect(fn) {
        var _fn = wrapAsync(fn);
        return initialParams(function reflectOn(args, reflectCallback) {
          args.push(function callback(error, cbArg) {
            if (error) {
              reflectCallback(null, { error });
            } else {
              var value;
              if (arguments.length <= 2) {
                value = cbArg;
              } else {
                value = slice(arguments, 1);
              }
              reflectCallback(null, { value });
            }
          });
          return _fn.apply(this, args);
        });
      }
      function reflectAll(tasks) {
        var results;
        if (isArray(tasks)) {
          results = arrayMap(tasks, reflect);
        } else {
          results = {};
          baseForOwn(tasks, function(task, key) {
            results[key] = reflect.call(this, task);
          });
        }
        return results;
      }
      function reject$1(eachfn, arr, iteratee, callback) {
        _filter(eachfn, arr, function(value, cb) {
          iteratee(value, function(err2, v) {
            cb(err2, !v);
          });
        }, callback);
      }
      var reject = doParallel(reject$1);
      var rejectLimit = doParallelLimit(reject$1);
      var rejectSeries = doLimit(rejectLimit, 1);
      function constant$1(value) {
        return function() {
          return value;
        };
      }
      function retry(opts, task, callback) {
        var DEFAULT_TIMES = 5;
        var DEFAULT_INTERVAL = 0;
        var options = {
          times: DEFAULT_TIMES,
          intervalFunc: constant$1(DEFAULT_INTERVAL)
        };
        function parseTimes(acc, t) {
          if (typeof t === "object") {
            acc.times = +t.times || DEFAULT_TIMES;
            acc.intervalFunc = typeof t.interval === "function" ? t.interval : constant$1(+t.interval || DEFAULT_INTERVAL);
            acc.errorFilter = t.errorFilter;
          } else if (typeof t === "number" || typeof t === "string") {
            acc.times = +t || DEFAULT_TIMES;
          } else {
            throw new Error("Invalid arguments for async.retry");
          }
        }
        if (arguments.length < 3 && typeof opts === "function") {
          callback = task || noop;
          task = opts;
        } else {
          parseTimes(options, opts);
          callback = callback || noop;
        }
        if (typeof task !== "function") {
          throw new Error("Invalid arguments for async.retry");
        }
        var _task = wrapAsync(task);
        var attempt = 1;
        function retryAttempt() {
          _task(function(err2) {
            if (err2 && attempt++ < options.times && (typeof options.errorFilter != "function" || options.errorFilter(err2))) {
              setTimeout(retryAttempt, options.intervalFunc(attempt));
            } else {
              callback.apply(null, arguments);
            }
          });
        }
        retryAttempt();
      }
      var retryable = function(opts, task) {
        if (!task) {
          task = opts;
          opts = null;
        }
        var _task = wrapAsync(task);
        return initialParams(function(args, callback) {
          function taskFn(cb) {
            _task.apply(null, args.concat(cb));
          }
          if (opts) retry(opts, taskFn, callback);
          else retry(taskFn, callback);
        });
      };
      function series(tasks, callback) {
        _parallel(eachOfSeries, tasks, callback);
      }
      var some = doParallel(_createTester(Boolean, identity));
      var someLimit = doParallelLimit(_createTester(Boolean, identity));
      var someSeries = doLimit(someLimit, 1);
      function sortBy(coll, iteratee, callback) {
        var _iteratee = wrapAsync(iteratee);
        map(coll, function(x2, callback2) {
          _iteratee(x2, function(err2, criteria) {
            if (err2) return callback2(err2);
            callback2(null, { value: x2, criteria });
          });
        }, function(err2, results) {
          if (err2) return callback(err2);
          callback(null, arrayMap(results.sort(comparator), baseProperty("value")));
        });
        function comparator(left, right) {
          var a = left.criteria, b = right.criteria;
          return a < b ? -1 : a > b ? 1 : 0;
        }
      }
      function timeout(asyncFn, milliseconds, info) {
        var fn = wrapAsync(asyncFn);
        return initialParams(function(args, callback) {
          var timedOut = false;
          var timer;
          function timeoutCallback() {
            var name = asyncFn.name || "anonymous";
            var error = new Error('Callback function "' + name + '" timed out.');
            error.code = "ETIMEDOUT";
            if (info) {
              error.info = info;
            }
            timedOut = true;
            callback(error);
          }
          args.push(function() {
            if (!timedOut) {
              callback.apply(null, arguments);
              clearTimeout(timer);
            }
          });
          timer = setTimeout(timeoutCallback, milliseconds);
          fn.apply(null, args);
        });
      }
      var nativeCeil = Math.ceil;
      var nativeMax = Math.max;
      function baseRange(start, end, step, fromRight) {
        var index2 = -1, length = nativeMax(nativeCeil((end - start) / (step || 1)), 0), result = Array(length);
        while (length--) {
          result[fromRight ? length : ++index2] = start;
          start += step;
        }
        return result;
      }
      function timeLimit(count, limit, iteratee, callback) {
        var _iteratee = wrapAsync(iteratee);
        mapLimit(baseRange(0, count, 1), limit, _iteratee, callback);
      }
      var times = doLimit(timeLimit, Infinity);
      var timesSeries = doLimit(timeLimit, 1);
      function transform(coll, accumulator, iteratee, callback) {
        if (arguments.length <= 3) {
          callback = iteratee;
          iteratee = accumulator;
          accumulator = isArray(coll) ? [] : {};
        }
        callback = once(callback || noop);
        var _iteratee = wrapAsync(iteratee);
        eachOf(coll, function(v, k, cb) {
          _iteratee(accumulator, v, k, cb);
        }, function(err2) {
          callback(err2, accumulator);
        });
      }
      function tryEach(tasks, callback) {
        var error = null;
        var result;
        callback = callback || noop;
        eachSeries(tasks, function(task, callback2) {
          wrapAsync(task)(function(err2, res) {
            if (arguments.length > 2) {
              result = slice(arguments, 1);
            } else {
              result = res;
            }
            error = err2;
            callback2(!err2);
          });
        }, function() {
          callback(error, result);
        });
      }
      function unmemoize(fn) {
        return function() {
          return (fn.unmemoized || fn).apply(null, arguments);
        };
      }
      function whilst(test, iteratee, callback) {
        callback = onlyOnce(callback || noop);
        var _iteratee = wrapAsync(iteratee);
        if (!test()) return callback(null);
        var next = function(err2) {
          if (err2) return callback(err2);
          if (test()) return _iteratee(next);
          var args = slice(arguments, 1);
          callback.apply(null, [null].concat(args));
        };
        _iteratee(next);
      }
      function until(test, iteratee, callback) {
        whilst(function() {
          return !test.apply(this, arguments);
        }, iteratee, callback);
      }
      var waterfall = function(tasks, callback) {
        callback = once(callback || noop);
        if (!isArray(tasks)) return callback(new Error("First argument to waterfall must be an array of functions"));
        if (!tasks.length) return callback();
        var taskIndex = 0;
        function nextTask(args) {
          var task = wrapAsync(tasks[taskIndex++]);
          args.push(onlyOnce(next));
          task.apply(null, args);
        }
        function next(err2) {
          if (err2 || taskIndex === tasks.length) {
            return callback.apply(null, arguments);
          }
          nextTask(slice(arguments, 1));
        }
        nextTask([]);
      };
      var index = {
        apply: apply2,
        applyEach,
        applyEachSeries,
        asyncify,
        auto,
        autoInject,
        cargo,
        compose,
        concat,
        concatLimit,
        concatSeries,
        constant,
        detect,
        detectLimit,
        detectSeries,
        dir,
        doDuring,
        doUntil,
        doWhilst,
        during,
        each: eachLimit,
        eachLimit: eachLimit$1,
        eachOf,
        eachOfLimit,
        eachOfSeries,
        eachSeries,
        ensureAsync,
        every,
        everyLimit,
        everySeries,
        filter,
        filterLimit,
        filterSeries,
        forever,
        groupBy,
        groupByLimit,
        groupBySeries,
        log,
        map,
        mapLimit,
        mapSeries,
        mapValues,
        mapValuesLimit,
        mapValuesSeries,
        memoize,
        nextTick,
        parallel: parallelLimit,
        parallelLimit: parallelLimit$1,
        priorityQueue,
        queue: queue$1,
        race,
        reduce,
        reduceRight,
        reflect,
        reflectAll,
        reject,
        rejectLimit,
        rejectSeries,
        retry,
        retryable,
        seq,
        series,
        setImmediate: setImmediate$1,
        some,
        someLimit,
        someSeries,
        sortBy,
        timeout,
        times,
        timesLimit: timeLimit,
        timesSeries,
        transform,
        tryEach,
        unmemoize,
        until,
        waterfall,
        whilst,
        // aliases
        all: every,
        allLimit: everyLimit,
        allSeries: everySeries,
        any: some,
        anyLimit: someLimit,
        anySeries: someSeries,
        find: detect,
        findLimit: detectLimit,
        findSeries: detectSeries,
        forEach: eachLimit,
        forEachSeries: eachSeries,
        forEachLimit: eachLimit$1,
        forEachOf: eachOf,
        forEachOfSeries: eachOfSeries,
        forEachOfLimit: eachOfLimit,
        inject: reduce,
        foldl: reduce,
        foldr: reduceRight,
        select: filter,
        selectLimit: filterLimit,
        selectSeries: filterSeries,
        wrapSync: asyncify
      };
      exports2["default"] = index;
      exports2.apply = apply2;
      exports2.applyEach = applyEach;
      exports2.applyEachSeries = applyEachSeries;
      exports2.asyncify = asyncify;
      exports2.auto = auto;
      exports2.autoInject = autoInject;
      exports2.cargo = cargo;
      exports2.compose = compose;
      exports2.concat = concat;
      exports2.concatLimit = concatLimit;
      exports2.concatSeries = concatSeries;
      exports2.constant = constant;
      exports2.detect = detect;
      exports2.detectLimit = detectLimit;
      exports2.detectSeries = detectSeries;
      exports2.dir = dir;
      exports2.doDuring = doDuring;
      exports2.doUntil = doUntil;
      exports2.doWhilst = doWhilst;
      exports2.during = during;
      exports2.each = eachLimit;
      exports2.eachLimit = eachLimit$1;
      exports2.eachOf = eachOf;
      exports2.eachOfLimit = eachOfLimit;
      exports2.eachOfSeries = eachOfSeries;
      exports2.eachSeries = eachSeries;
      exports2.ensureAsync = ensureAsync;
      exports2.every = every;
      exports2.everyLimit = everyLimit;
      exports2.everySeries = everySeries;
      exports2.filter = filter;
      exports2.filterLimit = filterLimit;
      exports2.filterSeries = filterSeries;
      exports2.forever = forever;
      exports2.groupBy = groupBy;
      exports2.groupByLimit = groupByLimit;
      exports2.groupBySeries = groupBySeries;
      exports2.log = log;
      exports2.map = map;
      exports2.mapLimit = mapLimit;
      exports2.mapSeries = mapSeries;
      exports2.mapValues = mapValues;
      exports2.mapValuesLimit = mapValuesLimit;
      exports2.mapValuesSeries = mapValuesSeries;
      exports2.memoize = memoize;
      exports2.nextTick = nextTick;
      exports2.parallel = parallelLimit;
      exports2.parallelLimit = parallelLimit$1;
      exports2.priorityQueue = priorityQueue;
      exports2.queue = queue$1;
      exports2.race = race;
      exports2.reduce = reduce;
      exports2.reduceRight = reduceRight;
      exports2.reflect = reflect;
      exports2.reflectAll = reflectAll;
      exports2.reject = reject;
      exports2.rejectLimit = rejectLimit;
      exports2.rejectSeries = rejectSeries;
      exports2.retry = retry;
      exports2.retryable = retryable;
      exports2.seq = seq;
      exports2.series = series;
      exports2.setImmediate = setImmediate$1;
      exports2.some = some;
      exports2.someLimit = someLimit;
      exports2.someSeries = someSeries;
      exports2.sortBy = sortBy;
      exports2.timeout = timeout;
      exports2.times = times;
      exports2.timesLimit = timeLimit;
      exports2.timesSeries = timesSeries;
      exports2.transform = transform;
      exports2.tryEach = tryEach;
      exports2.unmemoize = unmemoize;
      exports2.until = until;
      exports2.waterfall = waterfall;
      exports2.whilst = whilst;
      exports2.all = every;
      exports2.allLimit = everyLimit;
      exports2.allSeries = everySeries;
      exports2.any = some;
      exports2.anyLimit = someLimit;
      exports2.anySeries = someSeries;
      exports2.find = detect;
      exports2.findLimit = detectLimit;
      exports2.findSeries = detectSeries;
      exports2.forEach = eachLimit;
      exports2.forEachSeries = eachSeries;
      exports2.forEachLimit = eachLimit$1;
      exports2.forEachOf = eachOf;
      exports2.forEachOfSeries = eachOfSeries;
      exports2.forEachOfLimit = eachOfLimit;
      exports2.inject = reduce;
      exports2.foldl = reduce;
      exports2.foldr = reduceRight;
      exports2.select = filter;
      exports2.selectLimit = filterLimit;
      exports2.selectSeries = filterSeries;
      exports2.wrapSync = asyncify;
      Object.defineProperty(exports2, "__esModule", { value: true });
    }));
  }
});

// node_modules/doublearray/doublearray.js
var require_doublearray = __commonJS({
  "node_modules/doublearray/doublearray.js"(exports, module) {
    (function() {
      "use strict";
      var TERM_CHAR = "\0", TERM_CODE = 0, ROOT_ID = 0, NOT_FOUND = -1, BASE_SIGNED = true, CHECK_SIGNED = true, BASE_BYTES = 4, CHECK_BYTES = 4, MEMORY_EXPAND_RATIO = 2;
      var newBC = function(initial_size) {
        if (initial_size == null) {
          initial_size = 1024;
        }
        var initBase = function(_base, start, end) {
          for (var i2 = start; i2 < end; i2++) {
            _base[i2] = -i2 + 1;
          }
          if (0 < check.array[check.array.length - 1]) {
            var last_used_id = check.array.length - 2;
            while (0 < check.array[last_used_id]) {
              last_used_id--;
            }
            _base[start] = -last_used_id;
          }
        };
        var initCheck = function(_check, start, end) {
          for (var i2 = start; i2 < end; i2++) {
            _check[i2] = -i2 - 1;
          }
        };
        var realloc = function(min_size) {
          var new_size = min_size * MEMORY_EXPAND_RATIO;
          var base_new_array = newArrayBuffer(base2.signed, base2.bytes, new_size);
          initBase(base_new_array, base2.array.length, new_size);
          base_new_array.set(base2.array);
          base2.array = null;
          base2.array = base_new_array;
          var check_new_array = newArrayBuffer(check.signed, check.bytes, new_size);
          initCheck(check_new_array, check.array.length, new_size);
          check_new_array.set(check.array);
          check.array = null;
          check.array = check_new_array;
        };
        var first_unused_node = ROOT_ID + 1;
        var base2 = {
          signed: BASE_SIGNED,
          bytes: BASE_BYTES,
          array: newArrayBuffer(BASE_SIGNED, BASE_BYTES, initial_size)
        };
        var check = {
          signed: CHECK_SIGNED,
          bytes: CHECK_BYTES,
          array: newArrayBuffer(CHECK_SIGNED, CHECK_BYTES, initial_size)
        };
        base2.array[ROOT_ID] = 1;
        check.array[ROOT_ID] = ROOT_ID;
        initBase(base2.array, ROOT_ID + 1, base2.array.length);
        initCheck(check.array, ROOT_ID + 1, check.array.length);
        return {
          getBaseBuffer: function() {
            return base2.array;
          },
          getCheckBuffer: function() {
            return check.array;
          },
          loadBaseBuffer: function(base_buffer) {
            base2.array = base_buffer;
            return this;
          },
          loadCheckBuffer: function(check_buffer) {
            check.array = check_buffer;
            return this;
          },
          size: function() {
            return Math.max(base2.array.length, check.array.length);
          },
          getBase: function(index) {
            if (base2.array.length - 1 < index) {
              return -index + 1;
            }
            return base2.array[index];
          },
          getCheck: function(index) {
            if (check.array.length - 1 < index) {
              return -index - 1;
            }
            return check.array[index];
          },
          setBase: function(index, base_value) {
            if (base2.array.length - 1 < index) {
              realloc(index);
            }
            base2.array[index] = base_value;
          },
          setCheck: function(index, check_value) {
            if (check.array.length - 1 < index) {
              realloc(index);
            }
            check.array[index] = check_value;
          },
          setFirstUnusedNode: function(index) {
            first_unused_node = index;
          },
          getFirstUnusedNode: function() {
            return first_unused_node;
          },
          shrink: function() {
            var last_index = this.size() - 1;
            while (true) {
              if (0 <= check.array[last_index]) {
                break;
              }
              last_index--;
            }
            base2.array = base2.array.subarray(0, last_index + 2);
            check.array = check.array.subarray(0, last_index + 2);
          },
          calc: function() {
            var unused_count = 0;
            var size = check.array.length;
            for (var i2 = 0; i2 < size; i2++) {
              if (check.array[i2] < 0) {
                unused_count++;
              }
            }
            return {
              all: size,
              unused: unused_count,
              efficiency: (size - unused_count) / size
            };
          },
          dump: function() {
            var dump_base = "";
            var dump_check = "";
            var i2;
            for (i2 = 0; i2 < base2.array.length; i2++) {
              dump_base = dump_base + " " + this.getBase(i2);
            }
            for (i2 = 0; i2 < check.array.length; i2++) {
              dump_check = dump_check + " " + this.getCheck(i2);
            }
            console.log("base:" + dump_base);
            console.log("chck:" + dump_check);
            return "base:" + dump_base + " chck:" + dump_check;
          }
        };
      };
      function DoubleArrayBuilder(initial_size) {
        this.bc = newBC(initial_size);
        this.keys = [];
      }
      DoubleArrayBuilder.prototype.append = function(key, record) {
        this.keys.push({ k: key, v: record });
        return this;
      };
      DoubleArrayBuilder.prototype.build = function(keys, sorted) {
        if (keys == null) {
          keys = this.keys;
        }
        if (keys == null) {
          return new DoubleArray(this.bc);
        }
        if (sorted == null) {
          sorted = false;
        }
        var buff_keys = keys.map(function(k) {
          return {
            k: stringToUtf8Bytes(k.k + TERM_CHAR),
            v: k.v
          };
        });
        if (sorted) {
          this.keys = buff_keys;
        } else {
          this.keys = buff_keys.sort(function(k1, k2) {
            var b1 = k1.k;
            var b22 = k2.k;
            var min_length = Math.min(b1.length, b22.length);
            for (var pos = 0; pos < min_length; pos++) {
              if (b1[pos] === b22[pos]) {
                continue;
              }
              return b1[pos] - b22[pos];
            }
            return b1.length - b22.length;
          });
        }
        buff_keys = null;
        this._build(ROOT_ID, 0, 0, this.keys.length);
        return new DoubleArray(this.bc);
      };
      DoubleArrayBuilder.prototype._build = function(parent_index, position, start, length) {
        var children_info = this.getChildrenInfo(position, start, length);
        var _base = this.findAllocatableBase(children_info);
        this.setBC(parent_index, children_info, _base);
        for (var i2 = 0; i2 < children_info.length; i2 = i2 + 3) {
          var child_code = children_info[i2];
          if (child_code === TERM_CODE) {
            continue;
          }
          var child_start = children_info[i2 + 1];
          var child_len = children_info[i2 + 2];
          var child_index = _base + child_code;
          this._build(child_index, position + 1, child_start, child_len);
        }
      };
      DoubleArrayBuilder.prototype.getChildrenInfo = function(position, start, length) {
        var current_char = this.keys[start].k[position];
        var i2 = 0;
        var children_info = new Int32Array(length * 3);
        children_info[i2++] = current_char;
        children_info[i2++] = start;
        var next_pos = start;
        var start_pos = start;
        for (; next_pos < start + length; next_pos++) {
          var next_char = this.keys[next_pos].k[position];
          if (current_char !== next_char) {
            children_info[i2++] = next_pos - start_pos;
            children_info[i2++] = next_char;
            children_info[i2++] = next_pos;
            current_char = next_char;
            start_pos = next_pos;
          }
        }
        children_info[i2++] = next_pos - start_pos;
        children_info = children_info.subarray(0, i2);
        return children_info;
      };
      DoubleArrayBuilder.prototype.setBC = function(parent_id, children_info, _base) {
        var bc = this.bc;
        bc.setBase(parent_id, _base);
        var i2;
        for (i2 = 0; i2 < children_info.length; i2 = i2 + 3) {
          var code = children_info[i2];
          var child_id = _base + code;
          var prev_unused_id = -bc.getBase(child_id);
          var next_unused_id = -bc.getCheck(child_id);
          if (child_id !== bc.getFirstUnusedNode()) {
            bc.setCheck(prev_unused_id, -next_unused_id);
          } else {
            bc.setFirstUnusedNode(next_unused_id);
          }
          bc.setBase(next_unused_id, -prev_unused_id);
          var check = parent_id;
          bc.setCheck(child_id, check);
          if (code === TERM_CODE) {
            var start_pos = children_info[i2 + 1];
            var value = this.keys[start_pos].v;
            if (value == null) {
              value = 0;
            }
            var base2 = -value - 1;
            bc.setBase(child_id, base2);
          }
        }
      };
      DoubleArrayBuilder.prototype.findAllocatableBase = function(children_info) {
        var bc = this.bc;
        var _base;
        var curr = bc.getFirstUnusedNode();
        while (true) {
          _base = curr - children_info[0];
          if (_base < 0) {
            curr = -bc.getCheck(curr);
            continue;
          }
          var empty_area_found = true;
          for (var i2 = 0; i2 < children_info.length; i2 = i2 + 3) {
            var code = children_info[i2];
            var candidate_id = _base + code;
            if (!this.isUnusedNode(candidate_id)) {
              curr = -bc.getCheck(curr);
              empty_area_found = false;
              break;
            }
          }
          if (empty_area_found) {
            return _base;
          }
        }
      };
      DoubleArrayBuilder.prototype.isUnusedNode = function(index) {
        var bc = this.bc;
        var check = bc.getCheck(index);
        if (index === ROOT_ID) {
          return false;
        }
        if (check < 0) {
          return true;
        }
        return false;
      };
      function DoubleArray(bc) {
        this.bc = bc;
        this.bc.shrink();
      }
      DoubleArray.prototype.contain = function(key) {
        var bc = this.bc;
        key += TERM_CHAR;
        var buffer = stringToUtf8Bytes(key);
        var parent = ROOT_ID;
        var child = NOT_FOUND;
        for (var i2 = 0; i2 < buffer.length; i2++) {
          var code = buffer[i2];
          child = this.traverse(parent, code);
          if (child === NOT_FOUND) {
            return false;
          }
          if (bc.getBase(child) <= 0) {
            return true;
          } else {
            parent = child;
            continue;
          }
        }
        return false;
      };
      DoubleArray.prototype.lookup = function(key) {
        key += TERM_CHAR;
        var buffer = stringToUtf8Bytes(key);
        var parent = ROOT_ID;
        var child = NOT_FOUND;
        for (var i2 = 0; i2 < buffer.length; i2++) {
          var code = buffer[i2];
          child = this.traverse(parent, code);
          if (child === NOT_FOUND) {
            return NOT_FOUND;
          }
          parent = child;
        }
        var base2 = this.bc.getBase(child);
        if (base2 <= 0) {
          return -base2 - 1;
        } else {
          return NOT_FOUND;
        }
      };
      DoubleArray.prototype.commonPrefixSearch = function(key) {
        var buffer = stringToUtf8Bytes(key);
        var parent = ROOT_ID;
        var child = NOT_FOUND;
        var result = [];
        for (var i2 = 0; i2 < buffer.length; i2++) {
          var code = buffer[i2];
          child = this.traverse(parent, code);
          if (child !== NOT_FOUND) {
            parent = child;
            var grand_child = this.traverse(child, TERM_CODE);
            if (grand_child !== NOT_FOUND) {
              var base2 = this.bc.getBase(grand_child);
              var r = {};
              if (base2 <= 0) {
                r.v = -base2 - 1;
              }
              r.k = utf8BytesToString(arrayCopy(buffer, 0, i2 + 1));
              result.push(r);
            }
            continue;
          } else {
            break;
          }
        }
        return result;
      };
      DoubleArray.prototype.traverse = function(parent, code) {
        var child = this.bc.getBase(parent) + code;
        if (this.bc.getCheck(child) === parent) {
          return child;
        } else {
          return NOT_FOUND;
        }
      };
      DoubleArray.prototype.size = function() {
        return this.bc.size();
      };
      DoubleArray.prototype.calc = function() {
        return this.bc.calc();
      };
      DoubleArray.prototype.dump = function() {
        return this.bc.dump();
      };
      var newArrayBuffer = function(signed, bytes, size) {
        if (signed) {
          switch (bytes) {
            case 1:
              return new Int8Array(size);
            case 2:
              return new Int16Array(size);
            case 4:
              return new Int32Array(size);
            default:
              throw new RangeError("Invalid newArray parameter element_bytes:" + bytes);
          }
        } else {
          switch (bytes) {
            case 1:
              return new Uint8Array(size);
            case 2:
              return new Uint16Array(size);
            case 4:
              return new Uint32Array(size);
            default:
              throw new RangeError("Invalid newArray parameter element_bytes:" + bytes);
          }
        }
      };
      var arrayCopy = function(src, src_offset, length) {
        var buffer = new ArrayBuffer(length);
        var dstU8 = new Uint8Array(buffer, 0, length);
        var srcU8 = src.subarray(src_offset, length);
        dstU8.set(srcU8);
        return dstU8;
      };
      var stringToUtf8Bytes = function(str) {
        var bytes = new Uint8Array(new ArrayBuffer(str.length * 4));
        var i2 = 0, j = 0;
        while (i2 < str.length) {
          var unicode_code;
          var utf16_code = str.charCodeAt(i2++);
          if (utf16_code >= 55296 && utf16_code <= 56319) {
            var upper = utf16_code;
            var lower = str.charCodeAt(i2++);
            if (lower >= 56320 && lower <= 57343) {
              unicode_code = (upper - 55296) * (1 << 10) + (1 << 16) + (lower - 56320);
            } else {
              return null;
            }
          } else {
            unicode_code = utf16_code;
          }
          if (unicode_code < 128) {
            bytes[j++] = unicode_code;
          } else if (unicode_code < 1 << 11) {
            bytes[j++] = unicode_code >>> 6 | 192;
            bytes[j++] = unicode_code & 63 | 128;
          } else if (unicode_code < 1 << 16) {
            bytes[j++] = unicode_code >>> 12 | 224;
            bytes[j++] = unicode_code >> 6 & 63 | 128;
            bytes[j++] = unicode_code & 63 | 128;
          } else if (unicode_code < 1 << 21) {
            bytes[j++] = unicode_code >>> 18 | 240;
            bytes[j++] = unicode_code >> 12 & 63 | 128;
            bytes[j++] = unicode_code >> 6 & 63 | 128;
            bytes[j++] = unicode_code & 63 | 128;
          } else {
          }
        }
        return bytes.subarray(0, j);
      };
      var utf8BytesToString = function(bytes) {
        var str = "";
        var code, b1, b22, b3, b42, upper, lower;
        var i2 = 0;
        while (i2 < bytes.length) {
          b1 = bytes[i2++];
          if (b1 < 128) {
            code = b1;
          } else if (b1 >> 5 === 6) {
            b22 = bytes[i2++];
            code = (b1 & 31) << 6 | b22 & 63;
          } else if (b1 >> 4 === 14) {
            b22 = bytes[i2++];
            b3 = bytes[i2++];
            code = (b1 & 15) << 12 | (b22 & 63) << 6 | b3 & 63;
          } else {
            b22 = bytes[i2++];
            b3 = bytes[i2++];
            b42 = bytes[i2++];
            code = (b1 & 7) << 18 | (b22 & 63) << 12 | (b3 & 63) << 6 | b42 & 63;
          }
          if (code < 65536) {
            str += String.fromCharCode(code);
          } else {
            code -= 65536;
            upper = 55296 | code >> 10;
            lower = 56320 | code & 1023;
            str += String.fromCharCode(upper, lower);
          }
        }
        return str;
      };
      var doublearray = {
        builder: function(initial_size) {
          return new DoubleArrayBuilder(initial_size);
        },
        load: function(base_buffer, check_buffer) {
          var bc = newBC(0);
          bc.loadBaseBuffer(base_buffer);
          bc.loadCheckBuffer(check_buffer);
          return new DoubleArray(bc);
        }
      };
      if ("undefined" === typeof module) {
        window.doublearray = doublearray;
      } else {
        module.exports = doublearray;
      }
    })();
  }
});

// node_modules/@sglkc/kuromoji/src/util/ByteBuffer.js
var require_ByteBuffer = __commonJS({
  "node_modules/@sglkc/kuromoji/src/util/ByteBuffer.js"(exports, module) {
    "use strict";
    var stringToUtf8Bytes = function(str) {
      var bytes = new Uint8Array(str.length * 4);
      var i2 = 0, j = 0;
      while (i2 < str.length) {
        var unicode_code;
        var utf16_code = str.charCodeAt(i2++);
        if (utf16_code >= 55296 && utf16_code <= 56319) {
          var upper = utf16_code;
          var lower = str.charCodeAt(i2++);
          if (lower >= 56320 && lower <= 57343) {
            unicode_code = (upper - 55296) * (1 << 10) + (1 << 16) + (lower - 56320);
          } else {
            return null;
          }
        } else {
          unicode_code = utf16_code;
        }
        if (unicode_code < 128) {
          bytes[j++] = unicode_code;
        } else if (unicode_code < 1 << 11) {
          bytes[j++] = unicode_code >>> 6 | 192;
          bytes[j++] = unicode_code & 63 | 128;
        } else if (unicode_code < 1 << 16) {
          bytes[j++] = unicode_code >>> 12 | 224;
          bytes[j++] = unicode_code >> 6 & 63 | 128;
          bytes[j++] = unicode_code & 63 | 128;
        } else if (unicode_code < 1 << 21) {
          bytes[j++] = unicode_code >>> 18 | 240;
          bytes[j++] = unicode_code >> 12 & 63 | 128;
          bytes[j++] = unicode_code >> 6 & 63 | 128;
          bytes[j++] = unicode_code & 63 | 128;
        } else {
        }
      }
      return bytes.subarray(0, j);
    };
    var utf8BytesToString = function(bytes) {
      var str = "";
      var code, b1, b22, b3, b42, upper, lower;
      var i2 = 0;
      while (i2 < bytes.length) {
        b1 = bytes[i2++];
        if (b1 < 128) {
          code = b1;
        } else if (b1 >> 5 === 6) {
          b22 = bytes[i2++];
          code = (b1 & 31) << 6 | b22 & 63;
        } else if (b1 >> 4 === 14) {
          b22 = bytes[i2++];
          b3 = bytes[i2++];
          code = (b1 & 15) << 12 | (b22 & 63) << 6 | b3 & 63;
        } else {
          b22 = bytes[i2++];
          b3 = bytes[i2++];
          b42 = bytes[i2++];
          code = (b1 & 7) << 18 | (b22 & 63) << 12 | (b3 & 63) << 6 | b42 & 63;
        }
        if (code < 65536) {
          str += String.fromCharCode(code);
        } else {
          code -= 65536;
          upper = 55296 | code >> 10;
          lower = 56320 | code & 1023;
          str += String.fromCharCode(upper, lower);
        }
      }
      return str;
    };
    function ByteBuffer(arg) {
      var initial_size;
      if (arg == null) {
        initial_size = 1024 * 1024;
      } else if (typeof arg === "number") {
        initial_size = arg;
      } else if (arg instanceof Uint8Array) {
        this.buffer = arg;
        this.position = 0;
        return;
      } else {
        throw typeof arg + " is invalid parameter type for ByteBuffer constructor";
      }
      this.buffer = new Uint8Array(initial_size);
      this.position = 0;
    }
    ByteBuffer.prototype.size = function() {
      return this.buffer.length;
    };
    ByteBuffer.prototype.reallocate = function() {
      var new_array = new Uint8Array(this.buffer.length * 2);
      new_array.set(this.buffer);
      this.buffer = new_array;
    };
    ByteBuffer.prototype.shrink = function() {
      this.buffer = this.buffer.subarray(0, this.position);
      return this.buffer;
    };
    ByteBuffer.prototype.put = function(b) {
      if (this.buffer.length < this.position + 1) {
        this.reallocate();
      }
      this.buffer[this.position++] = b;
    };
    ByteBuffer.prototype.get = function(index) {
      if (index == null) {
        index = this.position;
        this.position += 1;
      }
      if (this.buffer.length < index + 1) {
        return 0;
      }
      return this.buffer[index];
    };
    ByteBuffer.prototype.putShort = function(num) {
      if (65535 < num) {
        throw num + " is over short value";
      }
      var lower = 255 & num;
      var upper = (65280 & num) >> 8;
      this.put(lower);
      this.put(upper);
    };
    ByteBuffer.prototype.getShort = function(index) {
      if (index == null) {
        index = this.position;
        this.position += 2;
      }
      if (this.buffer.length < index + 2) {
        return 0;
      }
      var lower = this.buffer[index];
      var upper = this.buffer[index + 1];
      var value = (upper << 8) + lower;
      if (value & 32768) {
        value = -(value - 1 ^ 65535);
      }
      return value;
    };
    ByteBuffer.prototype.putInt = function(num) {
      if (4294967295 < num) {
        throw num + " is over integer value";
      }
      var b0 = 255 & num;
      var b1 = (65280 & num) >> 8;
      var b22 = (16711680 & num) >> 16;
      var b3 = (4278190080 & num) >> 24;
      this.put(b0);
      this.put(b1);
      this.put(b22);
      this.put(b3);
    };
    ByteBuffer.prototype.getInt = function(index) {
      if (index == null) {
        index = this.position;
        this.position += 4;
      }
      if (this.buffer.length < index + 4) {
        return 0;
      }
      var b0 = this.buffer[index];
      var b1 = this.buffer[index + 1];
      var b22 = this.buffer[index + 2];
      var b3 = this.buffer[index + 3];
      return (b3 << 24) + (b22 << 16) + (b1 << 8) + b0;
    };
    ByteBuffer.prototype.readInt = function() {
      var pos = this.position;
      this.position += 4;
      return this.getInt(pos);
    };
    ByteBuffer.prototype.putString = function(str) {
      var bytes = stringToUtf8Bytes(str);
      for (var i2 = 0; i2 < bytes.length; i2++) {
        this.put(bytes[i2]);
      }
      this.put(0);
    };
    ByteBuffer.prototype.getString = function(index) {
      var buf = [], ch;
      if (index == null) {
        index = this.position;
      }
      while (true) {
        if (this.buffer.length < index + 1) {
          break;
        }
        ch = this.get(index++);
        if (ch === 0) {
          break;
        } else {
          buf.push(ch);
        }
      }
      this.position = index;
      return utf8BytesToString(buf);
    };
    module.exports = ByteBuffer;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/TokenInfoDictionary.js
var require_TokenInfoDictionary = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/TokenInfoDictionary.js"(exports, module) {
    "use strict";
    var ByteBuffer = require_ByteBuffer();
    function TokenInfoDictionary() {
      this.dictionary = new ByteBuffer(10 * 1024 * 1024);
      this.target_map = {};
      this.pos_buffer = new ByteBuffer(10 * 1024 * 1024);
    }
    TokenInfoDictionary.prototype.buildDictionary = function(entries) {
      var dictionary_entries = {};
      for (var i2 = 0; i2 < entries.length; i2++) {
        var entry2 = entries[i2];
        if (entry2.length < 4) {
          continue;
        }
        var surface_form = entry2[0];
        var left_id = entry2[1];
        var right_id = entry2[2];
        var word_cost = entry2[3];
        var feature = entry2.slice(4).join(",");
        if (!isFinite(left_id) || !isFinite(right_id) || !isFinite(word_cost)) {
          console.log(entry2);
        }
        var token_info_id = this.put(left_id, right_id, word_cost, surface_form, feature);
        dictionary_entries[token_info_id] = surface_form;
      }
      this.dictionary.shrink();
      this.pos_buffer.shrink();
      return dictionary_entries;
    };
    TokenInfoDictionary.prototype.put = function(left_id, right_id, word_cost, surface_form, feature) {
      var token_info_id = this.dictionary.position;
      var pos_id = this.pos_buffer.position;
      this.dictionary.putShort(left_id);
      this.dictionary.putShort(right_id);
      this.dictionary.putShort(word_cost);
      this.dictionary.putInt(pos_id);
      this.pos_buffer.putString(surface_form + "," + feature);
      return token_info_id;
    };
    TokenInfoDictionary.prototype.addMapping = function(source, target) {
      var mapping = this.target_map[source];
      if (mapping == null) {
        mapping = [];
      }
      mapping.push(target);
      this.target_map[source] = mapping;
    };
    TokenInfoDictionary.prototype.targetMapToBuffer = function() {
      var buffer = new ByteBuffer();
      var map_keys_size = Object.keys(this.target_map).length;
      buffer.putInt(map_keys_size);
      for (var key in this.target_map) {
        var values = this.target_map[key];
        var map_values_size = values.length;
        buffer.putInt(parseInt(key));
        buffer.putInt(map_values_size);
        for (var i2 = 0; i2 < values.length; i2++) {
          buffer.putInt(values[i2]);
        }
      }
      return buffer.shrink();
    };
    TokenInfoDictionary.prototype.loadDictionary = function(array_buffer) {
      this.dictionary = new ByteBuffer(array_buffer);
      return this;
    };
    TokenInfoDictionary.prototype.loadPosVector = function(array_buffer) {
      this.pos_buffer = new ByteBuffer(array_buffer);
      return this;
    };
    TokenInfoDictionary.prototype.loadTargetMap = function(array_buffer) {
      var buffer = new ByteBuffer(array_buffer);
      buffer.position = 0;
      this.target_map = {};
      buffer.readInt();
      while (true) {
        if (buffer.buffer.length < buffer.position + 1) {
          break;
        }
        var key = buffer.readInt();
        var map_values_size = buffer.readInt();
        for (var i2 = 0; i2 < map_values_size; i2++) {
          var value = buffer.readInt();
          this.addMapping(key, value);
        }
      }
      return this;
    };
    TokenInfoDictionary.prototype.getFeatures = function(token_info_id_str) {
      var token_info_id = parseInt(token_info_id_str);
      if (isNaN(token_info_id)) {
        return "";
      }
      var pos_id = this.dictionary.getInt(token_info_id + 6);
      return this.pos_buffer.getString(pos_id);
    };
    module.exports = TokenInfoDictionary;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/ConnectionCosts.js
var require_ConnectionCosts = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/ConnectionCosts.js"(exports, module) {
    "use strict";
    function ConnectionCosts(forward_dimension, backward_dimension) {
      this.forward_dimension = forward_dimension;
      this.backward_dimension = backward_dimension;
      this.buffer = new Int16Array(forward_dimension * backward_dimension + 2);
      this.buffer[0] = forward_dimension;
      this.buffer[1] = backward_dimension;
    }
    ConnectionCosts.prototype.put = function(forward_id, backward_id, cost) {
      var index = forward_id * this.backward_dimension + backward_id + 2;
      if (this.buffer.length < index + 1) {
        throw "ConnectionCosts buffer overflow";
      }
      this.buffer[index] = cost;
    };
    ConnectionCosts.prototype.get = function(forward_id, backward_id) {
      var index = forward_id * this.backward_dimension + backward_id + 2;
      if (this.buffer.length < index + 1) {
        throw "ConnectionCosts buffer overflow";
      }
      return this.buffer[index];
    };
    ConnectionCosts.prototype.loadConnectionCosts = function(connection_costs_buffer) {
      this.forward_dimension = connection_costs_buffer[0];
      this.backward_dimension = connection_costs_buffer[1];
      this.buffer = connection_costs_buffer;
    };
    module.exports = ConnectionCosts;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/CharacterClass.js
var require_CharacterClass = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/CharacterClass.js"(exports, module) {
    "use strict";
    function CharacterClass(class_id, class_name, is_always_invoke, is_grouping, max_length) {
      this.class_id = class_id;
      this.class_name = class_name;
      this.is_always_invoke = is_always_invoke;
      this.is_grouping = is_grouping;
      this.max_length = max_length;
    }
    module.exports = CharacterClass;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/InvokeDefinitionMap.js
var require_InvokeDefinitionMap = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/InvokeDefinitionMap.js"(exports, module) {
    "use strict";
    var ByteBuffer = require_ByteBuffer();
    var CharacterClass = require_CharacterClass();
    function InvokeDefinitionMap() {
      this.map = [];
      this.lookup_table = {};
    }
    InvokeDefinitionMap.load = function(invoke_def_buffer) {
      var invoke_def = new InvokeDefinitionMap();
      var character_category_definition = [];
      var buffer = new ByteBuffer(invoke_def_buffer);
      while (buffer.position + 1 < buffer.size()) {
        var class_id = character_category_definition.length;
        var is_always_invoke = buffer.get();
        var is_grouping = buffer.get();
        var max_length = buffer.getInt();
        var class_name = buffer.getString();
        character_category_definition.push(new CharacterClass(class_id, class_name, is_always_invoke, is_grouping, max_length));
      }
      invoke_def.init(character_category_definition);
      return invoke_def;
    };
    InvokeDefinitionMap.prototype.init = function(character_category_definition) {
      if (character_category_definition == null) {
        return;
      }
      for (var i2 = 0; i2 < character_category_definition.length; i2++) {
        var character_class = character_category_definition[i2];
        this.map[i2] = character_class;
        this.lookup_table[character_class.class_name] = i2;
      }
    };
    InvokeDefinitionMap.prototype.getCharacterClass = function(class_id) {
      return this.map[class_id];
    };
    InvokeDefinitionMap.prototype.lookup = function(class_name) {
      var class_id = this.lookup_table[class_name];
      if (class_id == null) {
        return null;
      }
      return class_id;
    };
    InvokeDefinitionMap.prototype.toBuffer = function() {
      var buffer = new ByteBuffer();
      for (var i2 = 0; i2 < this.map.length; i2++) {
        var char_class = this.map[i2];
        buffer.put(char_class.is_always_invoke);
        buffer.put(char_class.is_grouping);
        buffer.putInt(char_class.max_length);
        buffer.putString(char_class.class_name);
      }
      buffer.shrink();
      return buffer.buffer;
    };
    module.exports = InvokeDefinitionMap;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/CharacterDefinition.js
var require_CharacterDefinition = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/CharacterDefinition.js"(exports, module) {
    "use strict";
    var InvokeDefinitionMap = require_InvokeDefinitionMap();
    var CharacterClass = require_CharacterClass();
    var SurrogateAwareString = require_SurrogateAwareString();
    var DEFAULT_CATEGORY = "DEFAULT";
    function CharacterDefinition() {
      this.character_category_map = new Uint8Array(65536);
      this.compatible_category_map = new Uint32Array(65536);
      this.invoke_definition_map = null;
    }
    CharacterDefinition.load = function(cat_map_buffer, compat_cat_map_buffer, invoke_def_buffer) {
      var char_def = new CharacterDefinition();
      char_def.character_category_map = cat_map_buffer;
      char_def.compatible_category_map = compat_cat_map_buffer;
      char_def.invoke_definition_map = InvokeDefinitionMap.load(invoke_def_buffer);
      return char_def;
    };
    CharacterDefinition.parseCharCategory = function(class_id, parsed_category_def) {
      var category = parsed_category_def[1];
      var invoke = parseInt(parsed_category_def[2]);
      var grouping = parseInt(parsed_category_def[3]);
      var max_length = parseInt(parsed_category_def[4]);
      if (!isFinite(invoke) || invoke !== 0 && invoke !== 1) {
        console.log("char.def parse error. INVOKE is 0 or 1 in:" + invoke);
        return null;
      }
      if (!isFinite(grouping) || grouping !== 0 && grouping !== 1) {
        console.log("char.def parse error. GROUP is 0 or 1 in:" + grouping);
        return null;
      }
      if (!isFinite(max_length) || max_length < 0) {
        console.log("char.def parse error. LENGTH is 1 to n:" + max_length);
        return null;
      }
      var is_invoke = invoke === 1;
      var is_grouping = grouping === 1;
      return new CharacterClass(class_id, category, is_invoke, is_grouping, max_length);
    };
    CharacterDefinition.parseCategoryMapping = function(parsed_category_mapping) {
      var start = parseInt(parsed_category_mapping[1]);
      var default_category = parsed_category_mapping[2];
      var compatible_category = 3 < parsed_category_mapping.length ? parsed_category_mapping.slice(3) : [];
      if (!isFinite(start) || start < 0 || start > 65535) {
        console.log("char.def parse error. CODE is invalid:" + start);
      }
      return { start, default: default_category, compatible: compatible_category };
    };
    CharacterDefinition.parseRangeCategoryMapping = function(parsed_category_mapping) {
      var start = parseInt(parsed_category_mapping[1]);
      var end = parseInt(parsed_category_mapping[2]);
      var default_category = parsed_category_mapping[3];
      var compatible_category = 4 < parsed_category_mapping.length ? parsed_category_mapping.slice(4) : [];
      if (!isFinite(start) || start < 0 || start > 65535) {
        console.log("char.def parse error. CODE is invalid:" + start);
      }
      if (!isFinite(end) || end < 0 || end > 65535) {
        console.log("char.def parse error. CODE is invalid:" + end);
      }
      return { start, end, default: default_category, compatible: compatible_category };
    };
    CharacterDefinition.prototype.initCategoryMappings = function(category_mapping) {
      var code_point;
      if (category_mapping != null) {
        for (var i2 = 0; i2 < category_mapping.length; i2++) {
          var mapping = category_mapping[i2];
          var end = mapping.end || mapping.start;
          for (code_point = mapping.start; code_point <= end; code_point++) {
            this.character_category_map[code_point] = this.invoke_definition_map.lookup(mapping.default);
            for (var j = 0; j < mapping.compatible.length; j++) {
              var bitset = this.compatible_category_map[code_point];
              var compatible_category = mapping.compatible[j];
              if (compatible_category == null) {
                continue;
              }
              var class_id = this.invoke_definition_map.lookup(compatible_category);
              if (class_id == null) {
                continue;
              }
              var class_id_bit = 1 << class_id;
              bitset = bitset | class_id_bit;
              this.compatible_category_map[code_point] = bitset;
            }
          }
        }
      }
      var default_id = this.invoke_definition_map.lookup(DEFAULT_CATEGORY);
      if (default_id == null) {
        return;
      }
      for (code_point = 0; code_point < this.character_category_map.length; code_point++) {
        if (this.character_category_map[code_point] === 0) {
          this.character_category_map[code_point] = 1 << default_id;
        }
      }
    };
    CharacterDefinition.prototype.lookupCompatibleCategory = function(ch) {
      var classes = [];
      var code = ch.charCodeAt(0);
      var integer;
      if (code < this.compatible_category_map.length) {
        integer = this.compatible_category_map[code];
      }
      if (integer == null || integer === 0) {
        return classes;
      }
      for (var bit = 0; bit < 32; bit++) {
        if (integer << 31 - bit >>> 31 === 1) {
          var character_class = this.invoke_definition_map.getCharacterClass(bit);
          if (character_class == null) {
            continue;
          }
          classes.push(character_class);
        }
      }
      return classes;
    };
    CharacterDefinition.prototype.lookup = function(ch) {
      var class_id;
      var code = ch.charCodeAt(0);
      if (SurrogateAwareString.isSurrogatePair(ch)) {
        class_id = this.invoke_definition_map.lookup(DEFAULT_CATEGORY);
      } else if (code < this.character_category_map.length) {
        class_id = this.character_category_map[code];
      }
      if (class_id == null) {
        class_id = this.invoke_definition_map.lookup(DEFAULT_CATEGORY);
      }
      return this.invoke_definition_map.getCharacterClass(class_id);
    };
    module.exports = CharacterDefinition;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/UnknownDictionary.js
var require_UnknownDictionary = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/UnknownDictionary.js"(exports, module) {
    "use strict";
    var TokenInfoDictionary = require_TokenInfoDictionary();
    var CharacterDefinition = require_CharacterDefinition();
    var ByteBuffer = require_ByteBuffer();
    function UnknownDictionary() {
      this.dictionary = new ByteBuffer(10 * 1024 * 1024);
      this.target_map = {};
      this.pos_buffer = new ByteBuffer(10 * 1024 * 1024);
      this.character_definition = null;
    }
    UnknownDictionary.prototype = Object.create(TokenInfoDictionary.prototype);
    UnknownDictionary.prototype.characterDefinition = function(character_definition) {
      this.character_definition = character_definition;
      return this;
    };
    UnknownDictionary.prototype.lookup = function(ch) {
      return this.character_definition.lookup(ch);
    };
    UnknownDictionary.prototype.lookupCompatibleCategory = function(ch) {
      return this.character_definition.lookupCompatibleCategory(ch);
    };
    UnknownDictionary.prototype.loadUnknownDictionaries = function(unk_buffer, unk_pos_buffer, unk_map_buffer, cat_map_buffer, compat_cat_map_buffer, invoke_def_buffer) {
      this.loadDictionary(unk_buffer);
      this.loadPosVector(unk_pos_buffer);
      this.loadTargetMap(unk_map_buffer);
      this.character_definition = CharacterDefinition.load(cat_map_buffer, compat_cat_map_buffer, invoke_def_buffer);
    };
    module.exports = UnknownDictionary;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/DynamicDictionaries.js
var require_DynamicDictionaries = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/DynamicDictionaries.js"(exports, module) {
    "use strict";
    var doublearray = require_doublearray();
    var TokenInfoDictionary = require_TokenInfoDictionary();
    var ConnectionCosts = require_ConnectionCosts();
    var UnknownDictionary = require_UnknownDictionary();
    function DynamicDictionaries(trie, token_info_dictionary, connection_costs, unknown_dictionary) {
      if (trie != null) {
        this.trie = trie;
      } else {
        this.trie = doublearray.builder(0).build([
          { k: "", v: 1 }
        ]);
      }
      if (token_info_dictionary != null) {
        this.token_info_dictionary = token_info_dictionary;
      } else {
        this.token_info_dictionary = new TokenInfoDictionary();
      }
      if (connection_costs != null) {
        this.connection_costs = connection_costs;
      } else {
        this.connection_costs = new ConnectionCosts(0, 0);
      }
      if (unknown_dictionary != null) {
        this.unknown_dictionary = unknown_dictionary;
      } else {
        this.unknown_dictionary = new UnknownDictionary();
      }
    }
    DynamicDictionaries.prototype.loadTrie = function(base_buffer, check_buffer) {
      this.trie = doublearray.load(base_buffer, check_buffer);
      return this;
    };
    DynamicDictionaries.prototype.loadTokenInfoDictionaries = function(token_info_buffer, pos_buffer, target_map_buffer) {
      this.token_info_dictionary.loadDictionary(token_info_buffer);
      this.token_info_dictionary.loadPosVector(pos_buffer);
      this.token_info_dictionary.loadTargetMap(target_map_buffer);
      return this;
    };
    DynamicDictionaries.prototype.loadConnectionCosts = function(cc_buffer) {
      this.connection_costs.loadConnectionCosts(cc_buffer);
      return this;
    };
    DynamicDictionaries.prototype.loadUnknownDictionaries = function(unk_buffer, unk_pos_buffer, unk_map_buffer, cat_map_buffer, compat_cat_map_buffer, invoke_def_buffer) {
      this.unknown_dictionary.loadUnknownDictionaries(unk_buffer, unk_pos_buffer, unk_map_buffer, cat_map_buffer, compat_cat_map_buffer, invoke_def_buffer);
      return this;
    };
    module.exports = DynamicDictionaries;
  }
});

// node_modules/@sglkc/kuromoji/src/loader/DictionaryLoader.js
var require_DictionaryLoader = __commonJS({
  "node_modules/@sglkc/kuromoji/src/loader/DictionaryLoader.js"(exports, module) {
    "use strict";
    var async = require_async();
    var DynamicDictionaries = require_DynamicDictionaries();
    function DictionaryLoader(dic_path) {
      this.dic = new DynamicDictionaries();
      this.dic_path = dic_path;
    }
    DictionaryLoader.prototype.loadArrayBuffer = function(file, callback) {
      throw new Error("DictionaryLoader#loadArrayBuffer should be overwrite");
    };
    DictionaryLoader.prototype.load = function(load_callback) {
      var dic = this.dic;
      var dic_path = this.dic_path;
      var loadArrayBuffer = this.loadArrayBuffer;
      var dic_path_url = function(filename) {
        var separator = "/";
        var replace = new RegExp(separator + "{1,}", "g");
        var path = [dic_path, filename].join(separator).replace(replace, separator);
        return path;
      };
      async.parallel([
        // Trie
        function(callback) {
          async.map(["base.dat.gz", "check.dat.gz"], function(filename, _callback) {
            loadArrayBuffer(dic_path_url(filename), function(err2, buffer) {
              if (err2) {
                return _callback(err2);
              }
              _callback(null, buffer);
            });
          }, function(err2, buffers) {
            if (err2) {
              return callback(err2);
            }
            var base_buffer = new Int32Array(buffers[0]);
            var check_buffer = new Int32Array(buffers[1]);
            dic.loadTrie(base_buffer, check_buffer);
            callback(null);
          });
        },
        // Token info dictionaries
        function(callback) {
          async.map(["tid.dat.gz", "tid_pos.dat.gz", "tid_map.dat.gz"], function(filename, _callback) {
            loadArrayBuffer(dic_path_url(filename), function(err2, buffer) {
              if (err2) {
                return _callback(err2);
              }
              _callback(null, buffer);
            });
          }, function(err2, buffers) {
            if (err2) {
              return callback(err2);
            }
            var token_info_buffer = new Uint8Array(buffers[0]);
            var pos_buffer = new Uint8Array(buffers[1]);
            var target_map_buffer = new Uint8Array(buffers[2]);
            dic.loadTokenInfoDictionaries(token_info_buffer, pos_buffer, target_map_buffer);
            callback(null);
          });
        },
        // Connection cost matrix
        function(callback) {
          loadArrayBuffer(dic_path_url("cc.dat.gz"), function(err2, buffer) {
            if (err2) {
              return callback(err2);
            }
            var cc_buffer = new Int16Array(buffer);
            dic.loadConnectionCosts(cc_buffer);
            callback(null);
          });
        },
        // Unknown dictionaries
        function(callback) {
          async.map(["unk.dat.gz", "unk_pos.dat.gz", "unk_map.dat.gz", "unk_char.dat.gz", "unk_compat.dat.gz", "unk_invoke.dat.gz"], function(filename, _callback) {
            loadArrayBuffer(dic_path_url(filename), function(err2, buffer) {
              if (err2) {
                return _callback(err2);
              }
              _callback(null, buffer);
            });
          }, function(err2, buffers) {
            if (err2) {
              return callback(err2);
            }
            var unk_buffer = new Uint8Array(buffers[0]);
            var unk_pos_buffer = new Uint8Array(buffers[1]);
            var unk_map_buffer = new Uint8Array(buffers[2]);
            var cat_map_buffer = new Uint8Array(buffers[3]);
            var compat_cat_map_buffer = new Uint32Array(buffers[4]);
            var invoke_def_buffer = new Uint8Array(buffers[5]);
            dic.loadUnknownDictionaries(unk_buffer, unk_pos_buffer, unk_map_buffer, cat_map_buffer, compat_cat_map_buffer, invoke_def_buffer);
            callback(null);
          });
        }
      ], function(err2) {
        load_callback(err2, dic);
      });
    };
    module.exports = DictionaryLoader;
  }
});

// node_modules/@sglkc/kuromoji/src/loader/BrowserDictionaryLoader.js
var require_BrowserDictionaryLoader = __commonJS({
  "node_modules/@sglkc/kuromoji/src/loader/BrowserDictionaryLoader.js"(exports, module) {
    "use strict";
    var fflate = require_browser();
    var DictionaryLoader = require_DictionaryLoader();
    function BrowserDictionaryLoader(dic_path) {
      DictionaryLoader.apply(this, [dic_path]);
    }
    BrowserDictionaryLoader.prototype = Object.create(DictionaryLoader.prototype);
    BrowserDictionaryLoader.prototype.loadArrayBuffer = function(url, callback) {
      fetch(url).then(function(response) {
        if (!response.ok) {
          callback(response.statusText, null);
        }
        response.arrayBuffer().then(function(arraybuffer) {
          var gz = fflate.gunzipSync(new Uint8Array(arraybuffer));
          callback(null, gz.buffer);
        });
      }).catch(function(exception) {
        callback(exception, null);
      });
    };
    module.exports = BrowserDictionaryLoader;
  }
});

// node_modules/@sglkc/kuromoji/src/TokenizerBuilder.js
var require_TokenizerBuilder = __commonJS({
  "node_modules/@sglkc/kuromoji/src/TokenizerBuilder.js"(exports, module) {
    "use strict";
    var Tokenizer = require_Tokenizer();
    var DictionaryLoader = require_BrowserDictionaryLoader();
    function TokenizerBuilder(option) {
      if (option.dicPath == null) {
        this.dic_path = "dict/";
      } else {
        this.dic_path = option.dicPath;
      }
    }
    TokenizerBuilder.prototype.build = function(callback) {
      var loader = new DictionaryLoader(this.dic_path);
      loader.load(function(err2, dic) {
        callback(err2, new Tokenizer(dic));
      });
    };
    module.exports = TokenizerBuilder;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/builder/ConnectionCostsBuilder.js
var require_ConnectionCostsBuilder = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/builder/ConnectionCostsBuilder.js"(exports, module) {
    "use strict";
    var ConnectionCosts = require_ConnectionCosts();
    function ConnectionCostsBuilder() {
      this.lines = 0;
      this.connection_cost = null;
    }
    ConnectionCostsBuilder.prototype.putLine = function(line) {
      if (this.lines === 0) {
        var dimensions = line.split(" ");
        var forward_dimension = dimensions[0];
        var backward_dimension = dimensions[1];
        if (forward_dimension < 0 || backward_dimension < 0) {
          throw "Parse error of matrix.def";
        }
        this.connection_cost = new ConnectionCosts(forward_dimension, backward_dimension);
        this.lines++;
        return this;
      }
      var costs = line.split(" ");
      if (costs.length !== 3) {
        return this;
      }
      var forward_id = parseInt(costs[0]);
      var backward_id = parseInt(costs[1]);
      var cost = parseInt(costs[2]);
      if (forward_id < 0 || backward_id < 0 || !isFinite(forward_id) || !isFinite(backward_id) || this.connection_cost.forward_dimension <= forward_id || this.connection_cost.backward_dimension <= backward_id) {
        throw "Parse error of matrix.def";
      }
      this.connection_cost.put(forward_id, backward_id, cost);
      this.lines++;
      return this;
    };
    ConnectionCostsBuilder.prototype.build = function() {
      return this.connection_cost;
    };
    module.exports = ConnectionCostsBuilder;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/builder/CharacterDefinitionBuilder.js
var require_CharacterDefinitionBuilder = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/builder/CharacterDefinitionBuilder.js"(exports, module) {
    "use strict";
    var CharacterDefinition = require_CharacterDefinition();
    var InvokeDefinitionMap = require_InvokeDefinitionMap();
    var CATEGORY_DEF_PATTERN = /^(\w+)\s+(\d)\s+(\d)\s+(\d)/;
    var CATEGORY_MAPPING_PATTERN = /^(0x[0-9A-F]{4})(?:\s+([^#\s]+))(?:\s+([^#\s]+))*/;
    var RANGE_CATEGORY_MAPPING_PATTERN = /^(0x[0-9A-F]{4})\.\.(0x[0-9A-F]{4})(?:\s+([^#\s]+))(?:\s+([^#\s]+))*/;
    function CharacterDefinitionBuilder() {
      this.char_def = new CharacterDefinition();
      this.char_def.invoke_definition_map = new InvokeDefinitionMap();
      this.character_category_definition = [];
      this.category_mapping = [];
    }
    CharacterDefinitionBuilder.prototype.putLine = function(line) {
      var parsed_category_def = CATEGORY_DEF_PATTERN.exec(line);
      if (parsed_category_def != null) {
        var class_id = this.character_category_definition.length;
        var char_class = CharacterDefinition.parseCharCategory(class_id, parsed_category_def);
        if (char_class == null) {
          return;
        }
        this.character_category_definition.push(char_class);
        return;
      }
      var parsed_category_mapping = CATEGORY_MAPPING_PATTERN.exec(line);
      if (parsed_category_mapping != null) {
        var mapping = CharacterDefinition.parseCategoryMapping(parsed_category_mapping);
        this.category_mapping.push(mapping);
      }
      var parsed_range_category_mapping = RANGE_CATEGORY_MAPPING_PATTERN.exec(line);
      if (parsed_range_category_mapping != null) {
        var range_mapping = CharacterDefinition.parseRangeCategoryMapping(parsed_range_category_mapping);
        this.category_mapping.push(range_mapping);
      }
    };
    CharacterDefinitionBuilder.prototype.build = function() {
      this.char_def.invoke_definition_map.init(this.character_category_definition);
      this.char_def.initCategoryMappings(this.category_mapping);
      return this.char_def;
    };
    module.exports = CharacterDefinitionBuilder;
  }
});

// node_modules/@sglkc/kuromoji/src/dict/builder/DictionaryBuilder.js
var require_DictionaryBuilder = __commonJS({
  "node_modules/@sglkc/kuromoji/src/dict/builder/DictionaryBuilder.js"(exports, module) {
    "use strict";
    var doublearray = require_doublearray();
    var DynamicDictionaries = require_DynamicDictionaries();
    var TokenInfoDictionary = require_TokenInfoDictionary();
    var ConnectionCostsBuilder = require_ConnectionCostsBuilder();
    var CharacterDefinitionBuilder = require_CharacterDefinitionBuilder();
    var UnknownDictionary = require_UnknownDictionary();
    function DictionaryBuilder() {
      this.tid_entries = [];
      this.unk_entries = [];
      this.cc_builder = new ConnectionCostsBuilder();
      this.cd_builder = new CharacterDefinitionBuilder();
    }
    DictionaryBuilder.prototype.addTokenInfoDictionary = function(line) {
      var new_entry = line.split(",");
      this.tid_entries.push(new_entry);
      return this;
    };
    DictionaryBuilder.prototype.putCostMatrixLine = function(line) {
      this.cc_builder.putLine(line);
      return this;
    };
    DictionaryBuilder.prototype.putCharDefLine = function(line) {
      this.cd_builder.putLine(line);
      return this;
    };
    DictionaryBuilder.prototype.putUnkDefLine = function(line) {
      this.unk_entries.push(line.split(","));
      return this;
    };
    DictionaryBuilder.prototype.build = function() {
      var dictionaries = this.buildTokenInfoDictionary();
      var unknown_dictionary = this.buildUnknownDictionary();
      return new DynamicDictionaries(dictionaries.trie, dictionaries.token_info_dictionary, this.cc_builder.build(), unknown_dictionary);
    };
    DictionaryBuilder.prototype.buildTokenInfoDictionary = function() {
      var token_info_dictionary = new TokenInfoDictionary();
      var dictionary_entries = token_info_dictionary.buildDictionary(this.tid_entries);
      var trie = this.buildDoubleArray();
      for (var token_info_id in dictionary_entries) {
        var surface_form = dictionary_entries[token_info_id];
        var trie_id = trie.lookup(surface_form);
        token_info_dictionary.addMapping(trie_id, token_info_id);
      }
      return {
        trie,
        token_info_dictionary
      };
    };
    DictionaryBuilder.prototype.buildUnknownDictionary = function() {
      var unk_dictionary = new UnknownDictionary();
      var dictionary_entries = unk_dictionary.buildDictionary(this.unk_entries);
      var char_def = this.cd_builder.build();
      unk_dictionary.characterDefinition(char_def);
      for (var token_info_id in dictionary_entries) {
        var class_name = dictionary_entries[token_info_id];
        var class_id = char_def.invoke_definition_map.lookup(class_name);
        unk_dictionary.addMapping(class_id, token_info_id);
      }
      return unk_dictionary;
    };
    DictionaryBuilder.prototype.buildDoubleArray = function() {
      var trie_id = 0;
      var words = this.tid_entries.map(function(entry2) {
        var surface_form = entry2[0];
        return { k: surface_form, v: trie_id++ };
      });
      var builder = doublearray.builder(1024 * 1024);
      return builder.build(words);
    };
    module.exports = DictionaryBuilder;
  }
});

// node_modules/@sglkc/kuromoji/src/kuromoji.js
var require_kuromoji = __commonJS({
  "node_modules/@sglkc/kuromoji/src/kuromoji.js"(exports, module) {
    "use strict";
    var TokenizerBuilder = require_TokenizerBuilder();
    var DictionaryBuilder = require_DictionaryBuilder();
    var kuromoji2 = {
      builder: function(option) {
        return new TokenizerBuilder(option);
      },
      dictionaryBuilder: function() {
        return new DictionaryBuilder();
      }
    };
    module.exports = kuromoji2;
  }
});

// src/engine.js
var import_kuromoji = __toESM(require_kuromoji(), 1);

// src/lib/jp.js
var toHira = (s) => (s || "").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
var hasKanji = (s) => /[一-龯々㐀-䶵〆]/.test(s);
var hasKana = (s) => /[ぁ-んァ-ヶ]/.test(s);
var isJa = (s) => hasKana(s) || hasKanji(s);
var scriptOf = (s) => hasKanji(s) ? "kanji" : /[ァ-ヶ]/.test(s) ? "katakana" : "hiragana";
var R = {};
"\u3042a \u3044i \u3046u \u3048e \u304Ao \u304Bka \u304Dki \u304Fku \u3051ke \u3053ko \u3055sa \u3057shi \u3059su \u305Bse \u305Dso \u305Fta \u3061chi \u3064tsu \u3066te \u3068to \u306Ana \u306Bni \u306Cnu \u306Dne \u306Eno \u306Fha \u3072hi \u3075fu \u3078he \u307Bho \u307Ema \u307Fmi \u3080mu \u3081me \u3082mo \u3084ya \u3086yu \u3088yo \u3089ra \u308Ari \u308Bru \u308Cre \u308Dro \u308Fwa \u3092o \u3093n \u304Cga \u304Egi \u3050gu \u3052ge \u3054go \u3056za \u3058ji \u305Azu \u305Cze \u305Ezo \u3060da \u3062ji \u3065zu \u3067de \u3069do \u3070ba \u3073bi \u3076bu \u3079be \u307Cbo \u3071pa \u3074pi \u3077pu \u307Ape \u307Dpo \u3094vu \u3041a \u3043i \u3045u \u3047e \u3049o \u3083ya \u3085yu \u3087yo".split(" ").forEach((x2) => {
  R[x2[0]] = x2.slice(1);
});
function romaji(kana) {
  const h = toHira(kana);
  let o = "";
  for (let i2 = 0; i2 < h.length; i2++) {
    const c = h[i2], n = h[i2 + 1];
    if (c === "\u3063") {
      const r2 = R[n] || "";
      o += r2.startsWith("ch") ? "t" : r2[0] || "";
      continue;
    }
    if (c === "\u30FC") {
      o += o.slice(-1);
      continue;
    }
    let r = R[c];
    if (r === void 0) {
      o += c;
      continue;
    }
    if (n && "\u3083\u3085\u3087".includes(n) && r.endsWith("i")) {
      const y = R[n];
      r = r.slice(0, -1) + (/(sh|ch|j)$/.test(r.slice(0, -1)) ? y.slice(1) : y);
      i2++;
    } else if (n && "\u3041\u3043\u3045\u3047\u3049".includes(n) && /[ふてでゔうつしじち]/.test(c)) {
      r = (c === "\u3046" ? "w" : r.replace(/[aiueo]$/, "")) + R[n];
      i2++;
    }
    o += r;
  }
  return o;
}
function furigana(surface, reading) {
  const rd = toHira(reading);
  if (!hasKanji(surface) || !rd) return [[surface, ""]];
  const runs = surface.match(/[一-龯々㐀-䶵〆0-9０-９ヶ]+|[^一-龯々㐀-䶵〆0-9０-９ヶ]+/g);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp("^" + runs.map((r) => hasKanji(r) || /[0-9０-９]/.test(r) ? "(.+?)" : esc(toHira(r))).join("") + "$").exec(rd);
  if (!m) return [[surface, rd]];
  let k = 1;
  return runs.map((r) => hasKanji(r) || /[0-9０-９]/.test(r) ? [r, m[k++]] : [r, ""]);
}
var POS = { \u52D5\u8A5E: "verbo", \u5F62\u5BB9\u8A5E: "adjetivo -i", \u540D\u8A5E: "sustantivo", \u52A9\u8A5E: "part\xEDcula", \u52A9\u52D5\u8A5E: "auxiliar", \u526F\u8A5E: "adverbio", \u9023\u4F53\u8A5E: "determinante", \u63A5\u7D9A\u8A5E: "conjunci\xF3n", \u611F\u52D5\u8A5E: "interjecci\xF3n", \u63A5\u982D\u8A5E: "prefijo", \u30D5\u30A3\u30E9\u30FC: "muletilla" };
function posName(t) {
  if (t.pos === "\u540D\u8A5E") {
    const d = t.pos_detail_1, e = t.pos_detail_2;
    if (d === "\u56FA\u6709\u540D\u8A5E") return e === "\u4EBA\u540D" ? "nombre de persona" : e === "\u5730\u57DF" ? "nombre de lugar" : "nombre propio";
    if (d === "\u4EE3\u540D\u8A5E") return "pronombre";
    if (d === "\u5F62\u5BB9\u52D5\u8A5E\u8A9E\u5E79") return "adjetivo -na";
    if (d === "\u6570") return "n\xFAmero";
    if (d === "\u63A5\u5C3E") return "sufijo";
    if (d === "\u526F\u8A5E\u53EF\u80FD") return "sustantivo de tiempo";
    if (d === "\u30B5\u5909\u63A5\u7D9A") return "sustantivo (verbo con \u3059\u308B)";
  }
  return POS[t.pos] || "expresi\xF3n";
}
var AUX = { \u307E\u3059: "cort\xE9s", \u305F: "pasado", \u3060: "pasado", \u306A\u3044: "negativo", \u3093: "negativo", \u306C: "negativo (arcaico)", \u305F\u3044: "querer hacer", \u308C\u308B: "pasiva o potencial", \u3089\u308C\u308B: "pasiva o potencial", \u305B\u308B: "causativo", \u3055\u305B\u308B: "causativo", \u3066: "conexi\xF3n -te", \u3067: "conexi\xF3n -te", \u3070: "condicional", \u3046: "propuesta o intenci\xF3n", \u3088\u3046: "propuesta o intenci\xF3n", \u3044\u308B: "acci\xF3n en curso o estado", \u3066\u308B: "acci\xF3n en curso", \u3067\u308B: "acci\xF3n en curso", \u3057\u307E\u3046: "por completo / lamentablemente", \u3061\u3083\u3046: "por completo / lamentablemente", \u3058\u3083\u3046: "por completo / lamentablemente", \u304A\u304F: "de antemano", \u3068\u304F: "de antemano", \u307F\u308B: "probar a", \u304F\u308C\u308B: "favor hacia m\xED", \u3082\u3089\u3046: "recibir un favor", \u3042\u3052\u308B: "favor hacia otro", \u3084\u308B: "hacer por alguien", \u304F\u308B: "venir a / empezar a", \u6765\u308B: "venir a / empezar a", \u3044\u304F: "ir \u2026-ando", \u884C\u304F: "ir \u2026-ando", \u3042\u308B: "estado resultante", \u3059\u304E\u308B: "demasiado", \u904E\u304E\u308B: "demasiado", \u306A\u3055\u308B: "orden suave", \u304F\u3060\u3055\u308B: "por favor", \u3061\u3083: "si\u2026 (contracci\xF3n)", \u306A\u304C\u3089: "mientras", \u305F\u308A: "entre otras cosas", \u305F\u3089: "si / cuando", \u3089\u3057\u3044: "al parecer", \u3084\u304C\u308B: "desprecio", \u307E\u3044: "negaci\xF3n de intenci\xF3n", \u305D\u3046: "parece que" };
var FORM = { \u547D\u4EE4: "imperativo", \u4EEE\u5B9A: "condicional" };
var isPunct = (t) => t.pos === "\u8A18\u53F7" || /^[\s\p{P}\p{S}ー〜～]+$/u.test(t.surface_form);
var base = (t) => t.basic_form && t.basic_form !== "*" ? t.basic_form : t.surface_form;
function groupTokens(tokens, inDict = () => false) {
  const out = [];
  let i2 = 0;
  const read = (t) => toHira(t.reading && t.reading !== "*" ? t.reading : hasKanji(t.surface_form) ? "" : t.surface_form);
  while (i2 < tokens.length) {
    const t = tokens[i2];
    if (isPunct(t)) {
      out.push({ s: t.surface_form, punct: true });
      i2++;
      continue;
    }
    let j = i2 + 1, dictForm = null;
    if (t.pos !== "\u52A9\u8A5E" && t.pos !== "\u52A9\u52D5\u8A5E" && t.pos_detail_1 !== "\u56FA\u6709\u540D\u8A5E") for (let n = Math.min(6, tokens.length - i2); n > 1; n--) {
      const part = tokens.slice(i2, i2 + n);
      if (part.some(isPunct)) continue;
      const s2 = part.slice(0, -1).map((x2) => x2.surface_form).join(""), last = part[n - 1];
      const isInfl = last.pos === "\u52D5\u8A5E" || last.pos === "\u5F62\u5BB9\u8A5E";
      if (last.pos === "\u52A9\u52D5\u8A5E" && last.surface_form !== "\u306A\u3044") continue;
      const cand = s2 + (isInfl ? base(last) : last.surface_form);
      if ((hasKanji(cand) || /[ァ-ヶ]/.test(cand) || cand.length >= 4) && inDict(cand)) {
        j = i2 + n;
        dictForm = cand;
        break;
      }
    }
    const headEnd = j, head = tokens[j - 1];
    const infl = head.pos === "\u52D5\u8A5E" || head.pos === "\u5F62\u5BB9\u8A5E" || t.pos === "\u52A9\u52D5\u8A5E" && ["\u3060", "\u3067\u3059"].includes(base(t));
    const parts = [];
    if (infl) while (j < tokens.length) {
      const x2 = tokens[j], b = base(x2), prev = tokens[j - 1];
      const afterTe = ["\u3066", "\u3067"].includes(prev.surface_form) && prev.pos === "\u52A9\u8A5E";
      const ok = x2.pos === "\u52A9\u52D5\u8A5E" && !["\u3060", "\u3067\u3059"].includes(b) || x2.pos === "\u52A9\u52D5\u8A5E" && x2.surface_form === "\u3060" && head.pos === "\u52D5\u8A5E" && x2.conjugated_type === "\u7279\u6B8A\u30FB\u30BF" || x2.pos === "\u52D5\u8A5E" && x2.pos_detail_1 === "\u63A5\u5C3E" || x2.pos === "\u52D5\u8A5E" && x2.pos_detail_1 === "\u975E\u81EA\u7ACB" && (afterTe || head.pos === "\u52D5\u8A5E") || x2.pos === "\u52A9\u8A5E" && x2.pos_detail_1 === "\u63A5\u7D9A\u52A9\u8A5E" && ["\u3066", "\u3067", "\u3070", "\u3061\u3083", "\u3058\u3083", "\u306A\u304C\u3089"].includes(x2.surface_form) || x2.pos === "\u52A9\u8A5E" && ["\u305F\u308A", "\u3060\u308A"].includes(x2.surface_form);
      if (!ok) break;
      parts.push({ s: x2.surface_form, note: AUX[b] || AUX[x2.surface_form] || (x2.pos_detail_1 === "\u975E\u81EA\u7ACB" ? "verbo auxiliar " + b : "auxiliar") });
      j++;
    }
    const all = tokens.slice(i2, j), s = all.map((x2) => x2.surface_form).join("");
    const heads = tokens.slice(i2, headEnd);
    const f = Object.keys(FORM).find((k) => (head.conjugated_form || "").startsWith(k));
    const conj = [...f && !(f === "\u4EEE\u5B9A" && parts.length) ? [FORM[f]] : [], ...parts.map((p2) => p2.note)].filter((x2, k, a) => a.indexOf(x2) === k);
    if (/なけれ(ば)?(なら|いけ)|なきゃ|なくちゃ/.test(s)) conj.splice(0, conj.length, "obligaci\xF3n: tener que");
    const furi = all.flatMap((x2) => furigana(x2.surface_form, read(x2)));
    const r = all.map(read).join("");
    const particle = t.pos === "\u52A9\u8A5E";
    const single = heads.length === 1;
    out.push({
      s,
      base: dictForm || (single ? base(t) : heads.map((x2) => x2.surface_form).join("")),
      r,
      furi,
      romaji: particle && ["\u306F", "\u3078", "\u3092"].includes(s) ? { \u306F: "wa", \u3078: "e", \u3092: "o" }[s] : romaji(r || s),
      // lectura del lema, para elegir entre homógrafos (solo fiable si el lema aparece sin conjugar)
      br: single && t.surface_form === base(t) ? read(t) : "",
      pos: t.pos === "\u52A9\u52D5\u8A5E" && ["\u3060", "\u3067\u3059"].includes(base(t)) ? "c\xF3pula (ser)" : single ? posName(t) : head.pos === "\u540D\u8A5E" ? "sustantivo" : "expresi\xF3n",
      name: t.pos_detail_1 === "\u56FA\u6709\u540D\u8A5E",
      particle,
      d1: t.pos_detail_1,
      stem: infl && parts.length ? heads.map((x2) => x2.surface_form).join("") : "",
      parts,
      conj
    });
    i2 = j;
  }
  return out;
}

// src/lib/grammar.js
var RAW = `
desu|5|\uFF5E\u3067\u3059|es / soy / son (cort\xE9s)|C\xF3pula cort\xE9s. Va despu\xE9s de un sustantivo o adjetivo.|#\u540D\u8A5E \u3067\u3059;#\u5F62\u5BB9\u8A5E \u3067\u3059|\u79C1\u306F\u5B66\u751F\u3067\u3059\u3002|Soy estudiante.
da|5|\uFF5E\u3060|es / soy / son (informal)|C\xF3pula informal. En femenino o lenguaje suave a menudo se omite.|#\u540D\u8A5E \u3060&=\u3060 $;#\u540D\u8A5E \u3060&=\u3060 #\u52A9\u8A5E|\u3053\u308C\u306F\u5922\u3060\u3002|Esto es un sue\xF1o.
masu|5|\uFF5E\u307E\u3059|presente o futuro cort\xE9s|Se une a la ra\xEDz del verbo para hablar con cortes\xEDa.|#\u52D5\u8A5E =\u307E\u3059|\u6BCE\u65E5\u672C\u3092\u8AAD\u307F\u307E\u3059\u3002|Leo libros todos los d\xEDas.
masen|5|\uFF5E\u307E\u305B\u3093|negaci\xF3n cort\xE9s|Negativo de \uFF5E\u307E\u3059.|#\u52D5\u8A5E =\u307E\u305B =\u3093|\u304A\u9152\u306F\u98F2\u307F\u307E\u305B\u3093\u3002|No bebo alcohol.
mashita|5|\uFF5E\u307E\u3057\u305F|pasado cort\xE9s|Pasado de \uFF5E\u307E\u3059.|#\u52D5\u8A5E =\u307E\u3057 =\u305F|\u6628\u65E5\u6620\u753B\u3092\u898B\u307E\u3057\u305F\u3002|Ayer vi una pel\xEDcula.
mashou|5|\uFF5E\u307E\u3057\u3087\u3046|hagamos\u2026 / vamos a\u2026|Invitaci\xF3n o propuesta cort\xE9s.|=\u307E\u3057\u3087 =\u3046|\u4E00\u7DD2\u306B\u884C\u304D\u307E\u3057\u3087\u3046\u3002|Vamos juntos.
masenka|5|\uFF5E\u307E\u305B\u3093\u304B|\xBFno quieres\u2026? (invitaci\xF3n)|Invitaci\xF3n cort\xE9s, m\xE1s suave que \uFF5E\u307E\u3057\u3087\u3046.|=\u307E\u305B =\u3093 =\u304B|\u304A\u8336\u3092\u98F2\u307F\u307E\u305B\u3093\u304B\u3002|\xBFNo quieres tomar un t\xE9?
nai|5|\uFF5E\u306A\u3044|negaci\xF3n informal|Convierte el verbo en negativo: \u884C\u304F \u2192 \u884C\u304B\u306A\u3044.|#\u52D5\u8A5E =\u306A\u3044|\u4ECA\u65E5\u306F\u5B66\u6821\u306B\u884C\u304B\u306A\u3044\u3002|Hoy no voy a la escuela.
janai|5|\uFF5E\u3058\u3083\u306A\u3044 / \u3067\u306F\u306A\u3044|no es\u2026|Negaci\xF3n de la c\xF3pula. En anime tambi\xE9n se usa como \xAB\xBFno es as\xED?\xBB.|\u3058\u3083 =\u306A\u3044;=\u3067 \u306F =\u306A\u3044;=\u3058\u3083\u3042 =\u306A\u3044|\u5F7C\u306F\u60AA\u3044\u4EBA\u3058\u3083\u306A\u3044\u3002|\xC9l no es mala persona.
ta|5|\uFF5E\u305F|pasado informal|Pasado del verbo o adjetivo: \u98DF\u3079\u308B \u2192 \u98DF\u3079\u305F.|#\u52D5\u8A5E \u305F&=\u305F;#\u52D5\u8A5E =\u3060;#\u5F62\u5BB9\u8A5E =\u305F|\u3082\u3046\u98DF\u3079\u305F\u3002|Ya com\xED.
te-iru|5|\uFF5E\u3066\u3044\u308B / \uFF5E\u3066\u308B|estar haciendo; estado resultante|Acci\xF3n en curso (\u98DF\u3079\u3066\u3044\u308B, est\xE1 comiendo) o resultado que contin\xFAa (\u7D50\u5A5A\u3057\u3066\u3044\u308B, est\xE1 casado). Al hablar se contrae en \uFF5E\u3066\u308B.|\u3066|\u3067 \u3044\u308B;\u3066\u308B;\u3067\u308B&#\u52D5\u8A5E&@\u57FA\u672C $|\u4ECA\u3001\u672C\u3092\u8AAD\u3093\u3067\u3044\u308B\u3002|Ahora estoy leyendo un libro.
te-kudasai|5|\uFF5E\u3066\u304F\u3060\u3055\u3044|por favor, haz\u2026|Petici\xF3n cort\xE9s.|\u3066|\u3067 \u304F\u3060\u3055\u3044|\u304F\u3060\u3055\u308B|\u3061\u3087\u3063\u3068\u5F85\u3063\u3066\u304F\u3060\u3055\u3044\u3002|Espera un momento, por favor.
naide|5|\uFF5E\u306A\u3044\u3067|no hagas\u2026 / sin hacer\u2026|Petici\xF3n negativa. Con \u304F\u3060\u3055\u3044 es m\xE1s cort\xE9s.|=\u306A\u3044 =\u3067|\u5FC3\u914D\u3057\u306A\u3044\u3067\u3002|No te preocupes.
te-req|5|\uFF5E\u3066 (al final)|haz\u2026 (petici\xF3n informal)|La forma \u3066 al final de la frase pide algo de manera cercana.|#\u52D5\u8A5E =\u3066|=\u3067 $|\u65E9\u304F\u6765\u3066\u3002|Ven r\xE1pido.
te-seq|5|\uFF5E\u3066\u3001\uFF5E|y luego\u2026 / al\u2026|Une acciones en orden o indica causa.|#\u52D5\u8A5E =\u3066|=\u3067 =\u3001|\u5BB6\u306B\u5E30\u3063\u3066\u3001\u5BDD\u307E\u3059\u3002|Vuelvo a casa y duermo.
te-mo-ii|5|\uFF5E\u3066\u3082\u3044\u3044|se puede\u2026 / \xBFpuedo\u2026?|Permiso.|\u3066|\u3067 \u3082 \u3044\u3044|\u826F\u3044|\u3088\u3044;\u3066|\u3067 \u3082 \u3088\u308D\u3057\u3044|\u3053\u3053\u306B\u5EA7\u3063\u3066\u3082\u3044\u3044\u3067\u3059\u304B\u3002|\xBFPuedo sentarme aqu\xED?
te-wa-ikenai|5|\uFF5E\u3066\u306F\u3044\u3051\u306A\u3044|no se debe\u2026 / est\xE1 prohibido|Prohibici\xF3n. Tambi\xE9n \uFF5E\u3061\u3083\u3044\u3051\u306A\u3044 y \uFF5E\u3061\u3083\u30C0\u30E1.|\u3066|\u3067 \u306F \u3044\u3051\u308B =\u306A\u3044;\u3066|\u3067 \u306F \u3044\u3051\u308B =\u307E\u305B;\u3061\u3083 \u3044\u3051\u308B;\u3061\u3083 \u3060\u3081|\u30C0\u30E1;\u3066|\u3067 \u306F \u3060\u3081|\u30C0\u30E1|\u3053\u3053\u3067\u6CF3\u3044\u3067\u306F\u3044\u3051\u306A\u3044\u3002|No se debe nadar aqu\xED.
tai|5|\uFF5E\u305F\u3044|querer hacer\u2026|Expresa deseo propio. Se conjuga como adjetivo: \u305F\u304F\u306A\u3044, \u305F\u304B\u3063\u305F.|#\u52D5\u8A5E \u305F\u3044|\u6D77\u306B\u884C\u304D\u305F\u3044\u3002|Quiero ir al mar.
ga-hoshii|5|\uFF5E\u304C\u6B32\u3057\u3044|querer (algo)|Deseo de tener un objeto.|\u304C \u6B32\u3057\u3044|\u307B\u3057\u3044|\u65B0\u3057\u3044\u9774\u304C\u6B32\u3057\u3044\u3002|Quiero zapatos nuevos.
kara|5|\uFF5E\u304B\u3089|porque / as\xED que|La causa va antes de \u304B\u3089.|#\u52D5\u8A5E|#\u52A9\u52D5\u8A5E|#\u5F62\u5BB9\u8A5E \u304B\u3089&#\u52A9\u8A5E|\u5371\u306A\u3044\u304B\u3089\u3001\u6765\u306A\u3044\u3067\u3002|Es peligroso, as\xED que no vengas.
kara-made|5|\uFF5E\u304B\u3089\uFF5E\u307E\u3067|desde\u2026 hasta\u2026|Punto de inicio y final en tiempo o espacio.|/\u304B\u3089.{1,10}\u307E\u3067/|\u671D\u304B\u3089\u6669\u307E\u3067\u50CD\u304F\u3002|Trabajo de la ma\xF1ana a la noche.
kedo|5|\uFF5E\u3051\u3069 / \uFF5E\u304C|pero / aunque|Contraste. A menudo queda al final para suavizar.|\u3051\u3069;\u3051\u308C\u3069;\u3051\u308C\u3069\u3082;\u3051\u3069\u3082|\u9AD8\u3044\u3051\u3069\u3001\u8CB7\u3044\u305F\u3044\u3002|Es caro, pero quiero comprarlo.
ga-suki|5|\uFF5E\u304C\u597D\u304D|gustar|Lo que gusta lleva \u304C, no \u3092.|\u304C \u597D\u304D;\u304C \u5927\u597D\u304D|\u732B\u304C\u597D\u304D\u3067\u3059\u3002|Me gustan los gatos.
koto-ga-dekiru|5|\uFF5E\u3053\u3068\u304C\u3067\u304D\u308B|poder / saber hacer\u2026|Capacidad o posibilidad, algo m\xE1s formal que la forma potencial.|\u3053\u3068 \u304C \u3067\u304D\u308B;\u3053\u3068 \u304C \u51FA\u6765\u308B|\u6CF3\u3050\u3053\u3068\u304C\u3067\u304D\u308B\u3002|Puedo nadar.
ta-koto-ga-aru|5|\uFF5E\u305F\u3053\u3068\u304C\u3042\u308B|haber hecho\u2026 alguna vez|Experiencia pasada.|=\u305F|=\u3060 \u3053\u3068 \u304C|\u3082|\u306F \u3042\u308B;=\u305F|=\u3060 \u3053\u3068 \u304C|\u3082|\u306F =\u306A\u3044|\u65E5\u672C\u306B\u884C\u3063\u305F\u3053\u3068\u304C\u3042\u308B\u3002|He estado en Jap\xF3n.
mae-ni|5|\uFF5E\u524D\u306B|antes de\u2026|Verbo en forma diccionario + \u524D\u306B.|#\u52D5\u8A5E \u524D \u306B;\u306E \u524D \u306B|\u5BDD\u308B\u524D\u306B\u6B6F\u3092\u78E8\u304F\u3002|Me lavo los dientes antes de dormir.
ta-ato|5|\uFF5E\u305F\u5F8C\u3067|despu\xE9s de\u2026|Verbo en pasado + \u5F8C.|=\u305F|=\u3060 \u5F8C;\u306E \u5F8C \u3067|\u306B|\u98DF\u3079\u305F\u5F8C\u3067\u3001\u52C9\u5F37\u3059\u308B\u3002|Estudio despu\xE9s de comer.
yori|5|\uFF5E\u3088\u308A|m\xE1s que\u2026|Comparaci\xF3n: A \u306F B \u3088\u308A\uFF5E.|\u3088\u308A&#\u52A9\u8A5E|\u5F1F\u306F\u79C1\u3088\u308A\u80CC\u304C\u9AD8\u3044\u3002|Mi hermano menor es m\xE1s alto que yo.
hou-ga-ii|5|\uFF5E\u307B\u3046\u304C\u3044\u3044|es mejor\u2026|Consejo. Con pasado: \u305F\u307B\u3046\u304C\u3044\u3044.|\u307B\u3046|\u65B9 \u304C \u3044\u3044|\u3088\u3044|\u826F\u3044|\u65E9\u304F\u5BDD\u305F\u307B\u3046\u304C\u3044\u3044\u3002|Es mejor que te acuestes temprano.
deshou|5|\uFF5E\u3067\u3057\u3087\u3046 / \uFF5E\u3060\u308D\u3046|probablemente / \xBFverdad?|Suposici\xF3n. \u3060\u308D\u3046 es informal.|=\u3067\u3057\u3087 =\u3046;=\u3060\u308D =\u3046;=\u3067\u3057\u3087 $|\u660E\u65E5\u306F\u96E8\u3067\u3057\u3087\u3046\u3002|Ma\xF1ana probablemente llueva.
no-q|5|\uFF5E\u306E\uFF1F / \uFF5E\u3093\u3067\u3059\u304B|\xBFes que\u2026?|Pide o da una explicaci\xF3n.|=\u3093|\u306E \u3067\u3059;=\u3093|\u306E \u3060|\u3069\u3046\u3057\u3066\u6CE3\u3044\u3066\u3044\u308B\u3093\u3067\u3059\u304B\u3002|\xBFPor qu\xE9 est\xE1s llorando?
ka-q|5|\uFF5E\u304B|\xBF\u2026?|Convierte la frase en pregunta.|=\u304B $|\u3053\u308C\u306F\u4F55\u3067\u3059\u304B\u3002|\xBFQu\xE9 es esto?
ne|5|\uFF5E\u306D|\xBFverdad?, \xBFno?|Busca que el otro est\xE9 de acuerdo.|=\u306D&#\u52A9\u8A5E $|\u3044\u3044\u5929\u6C17\u3067\u3059\u306D\u3002|Hace buen tiempo, \xBFno?
yo|5|\uFF5E\u3088|(\xE9nfasis) te lo digo|Da informaci\xF3n nueva o insiste.|=\u3088&#\u52A9\u8A5E $|\u5927\u4E08\u592B\u3067\u3059\u3088\u3002|Est\xE1 bien, tranquilo.
ni-iku|5|\uFF5E\u306B\u884C\u304F / \uFF5E\u306B\u6765\u308B|ir / venir a hacer\u2026|Prop\xF3sito del movimiento: ra\xEDz del verbo + \u306B.|#\u52D5\u8A5E&@\u9023\u7528 \u306B \u884C\u304F|\u6765\u308B|\u6620\u753B\u3092\u898B\u306B\u884C\u304F\u3002|Voy a ver una pel\xEDcula.
naru|5|\uFF5E\u306B\u306A\u308B / \uFF5E\u304F\u306A\u308B|volverse, llegar a ser|Cambio de estado.|\u306B \u306A\u308B;#\u5F62\u5BB9\u8A5E&@\u9023\u7528 \u306A\u308B|\u6625\u306B\u306A\u308B\u3068\u6696\u304B\u304F\u306A\u308B\u3002|Cuando llega la primavera, hace m\xE1s calor.
sugiru|4|\uFF5E\u3059\u304E\u308B|demasiado\u2026|Exceso. Se une a la ra\xEDz del verbo o adjetivo.|\u3059\u304E\u308B;\u904E\u304E\u308B&#\u52D5\u8A5E&@\u9023\u7528|\u98DF\u3079\u3059\u304E\u305F\u3002|Com\xED demasiado.
nagara|4|\uFF5E\u306A\u304C\u3089|mientras\u2026|Dos acciones simult\xE1neas de la misma persona.|#\u52D5\u8A5E \u306A\u304C\u3089|\u97F3\u697D\u3092\u805E\u304D\u306A\u304C\u3089\u6B69\u304F\u3002|Camino mientras escucho m\xFAsica.
tsumori|4|\uFF5E\u3064\u3082\u308A|tener la intenci\xF3n de\u2026|Plan o intenci\xF3n personal.|\u3064\u3082\u308A|\u660E\u65E5\u51FA\u304B\u3051\u308B\u3064\u3082\u308A\u3060\u3002|Ma\xF1ana tengo la intenci\xF3n de salir.
you-to-omou|4|\uFF5E\u3088\u3046\u3068\u601D\u3046|pienso hacer\u2026|Forma volitiva + \u3068\u601D\u3046.|\u3046 \u3068 \u601D\u3046|\u65E5\u672C\u3078\u884C\u3053\u3046\u3068\u601D\u3046\u3002|Pienso ir a Jap\xF3n.
volitional|4|\uFF5E\u3088\u3046 / \uFF5E\u304A\u3046|hagamos\u2026 / voy a\u2026|Forma volitiva informal: \u884C\u304F \u2192 \u884C\u3053\u3046.|#\u52D5\u8A5E&@\u672A\u7136\u30A6 =\u3046;#\u52D5\u8A5E =\u3088\u3046&#\u52A9\u52D5\u8A5E|\u3055\u3042\u3001\u884C\u3053\u3046\uFF01|\xA1Bueno, vamos!
potential|4|\uFF5E\u3089\u308C\u308B / \uFF5E\u3048\u308B|poder hacer\u2026 / ser hecho|Con verbos en -eru/-iru, \u3089\u308C\u308B puede ser potencial o pasiva.|#\u52D5\u8A5E \u3089\u308C\u308B|\u3053\u306E\u9B5A\u306F\u98DF\u3079\u3089\u308C\u308B\u3002|Este pescado se puede comer.
passive|4|\uFF5E\u308C\u308B (pasiva)|ser \u2026-ado / me hicieron\u2026|Voz pasiva. A veces indica que algo molest\xF3 al hablante.|#\u52D5\u8A5E \u308C\u308B&#\u52D5\u8A5E|\u5148\u751F\u306B\u53F1\u3089\u308C\u305F\u3002|El profesor me rega\xF1\xF3.
causative|4|\uFF5E\u305B\u308B / \uFF5E\u3055\u305B\u308B|hacer o dejar que alguien haga\u2026|Causativa: obligar o permitir.|#\u52D5\u8A5E \u305B\u308B;#\u52D5\u8A5E \u3055\u305B\u308B;\u3059\u308B&=\u3055 \u305B\u308B|\u5B50\u4F9B\u306B\u91CE\u83DC\u3092\u98DF\u3079\u3055\u305B\u308B\u3002|Hago que mi hijo coma verduras.
te-shimau|4|\uFF5E\u3066\u3057\u307E\u3046 / \uFF5E\u3061\u3083\u3046|hacer por completo / lamentablemente\u2026|Acci\xF3n terminada o con arrepentimiento. Contracciones: \u3061\u3083\u3046, \u3058\u3083\u3046.|\u3066|\u3067 \u3057\u307E\u3046;\u3061\u3083\u3046;\u3058\u3083\u3046;\u3061\u307E\u3046|\u5BBF\u984C\u3092\u5FD8\u308C\u3066\u3057\u307E\u3063\u305F\u3002|Se me olvid\xF3 la tarea.
te-miru|4|\uFF5E\u3066\u307F\u308B|probar a hacer\u2026|Hacer algo para ver qu\xE9 pasa.|\u3066|\u3067 \u307F\u308B|\u898B\u308B|\u3053\u306E\u670D\u3092\u7740\u3066\u307F\u308B\u3002|Voy a probarme esta ropa.
te-oku|4|\uFF5E\u3066\u304A\u304F / \uFF5E\u3068\u304F|dejar hecho\u2026|Preparar algo de antemano o dejarlo as\xED.|\u3066|\u3067 \u304A\u304F;\u3068\u304F&#\u52D5\u8A5E|\u6C34\u3092\u8CB7\u3063\u3066\u304A\u304F\u3002|Dejo comprada el agua.
te-kureru|4|\uFF5E\u3066\u304F\u308C\u308B|hacer algo por m\xED|Alguien me hace un favor.|\u3066|\u3067 \u304F\u308C\u308B;\u3066|\u3067 \u304F\u308C $|\u53CB\u9054\u304C\u52A9\u3051\u3066\u304F\u308C\u305F\u3002|Un amigo me ayud\xF3.
te-ageru|4|\uFF5E\u3066\u3042\u3052\u308B / \uFF5E\u3066\u3084\u308B|hacer algo por alguien|Yo hago un favor. \uFF5E\u3066\u3084\u308B es brusco y muy usado en anime.|\u3066|\u3067 \u3042\u3052\u308B;\u3066|\u3067 \u3084\u308B|\u6559\u3048\u3066\u3042\u3052\u308B\u3002|Te lo ense\xF1o.
te-morau|4|\uFF5E\u3066\u3082\u3089\u3046|conseguir que alguien haga\u2026|Recibir un favor.|\u3066|\u3067 \u3082\u3089\u3046;\u3066|\u3067 \u3044\u305F\u3060\u304F|\u5148\u751F\u306B\u898B\u3066\u3082\u3089\u3046\u3002|Le pido al profesor que lo vea.
te-kuru|4|\uFF5E\u3066\u304F\u308B / \uFF5E\u3066\u3044\u304F|empezar a\u2026 / ir \u2026-ando|Cambio o movimiento hacia el hablante (\u304F\u308B) o alej\xE1ndose (\u3044\u304F).|\u3066|\u3067 \u304F\u308B|\u6765\u308B;\u3066|\u3067 \u3044\u304F|\u884C\u304F|\u5BD2\u304F\u306A\u3063\u3066\u304D\u305F\u3002|Est\xE1 empezando a hacer fr\xEDo.
te-ta|4|\uFF5E\u3066\u3044\u305F|estaba haciendo\u2026|Pasado de \uFF5E\u3066\u3044\u308B.|\u3066|\u3067 =\u3044 =\u305F;=\u3066|=\u3067 \u305F&=\u305F|\u5F7C\u3092\u5F85\u3063\u3066\u3044\u305F\u3002|Lo estaba esperando.
nakereba|4|\uFF5E\u306A\u3051\u308C\u3070\u306A\u3089\u306A\u3044|tener que\u2026|Obligaci\xF3n. Tambi\xE9n \uFF5E\u306A\u304D\u3083 y \uFF5E\u306A\u304F\u3061\u3083 al hablar.|=\u306A\u3051\u308C \u3070;\u306A\u304D\u3083;=\u306A\u304F \u3061\u3083;/\u306A\u304F\u3066\u306F(\u3044\u3051|\u306A\u3089)/|\u3082\u3046\u5E30\u3089\u306A\u3051\u308C\u3070\u306A\u3089\u306A\u3044\u3002|Ya tengo que irme a casa.
nakutemoii|4|\uFF5E\u306A\u304F\u3066\u3082\u3044\u3044|no hace falta\u2026|Ausencia de obligaci\xF3n.|=\u306A\u304F \u3066 \u3082 \u3044\u3044|\u6025\u304C\u306A\u304F\u3066\u3082\u3044\u3044\u3002|No hace falta que te apures.
tara|4|\uFF5E\u305F\u3089|si\u2026 / cuando\u2026|Condici\xF3n o momento en que algo se cumple.|=\u305F\u3089;=\u3060\u3089|\u96E8\u304C\u964D\u3063\u305F\u3089\u3001\u884C\u304B\u306A\u3044\u3002|Si llueve, no voy.
ba|4|\uFF5E\u3070|si\u2026 (condici\xF3n)|Condici\xF3n general: \u884C\u304F \u2192 \u884C\u3051\u3070.|#\u52D5\u8A5E&@\u4EEE\u5B9A \u3070;#\u5F62\u5BB9\u8A5E&@\u4EEE\u5B9A \u3070;=\u306A\u3089 =\u3070|\u6025\u3052\u3070\u9593\u306B\u5408\u3046\u3002|Si te apuras, llegas a tiempo.
nara|4|\uFF5E\u306A\u3089|si es el caso de\u2026|Retoma lo dicho y aconseja u opina.|#\u540D\u8A5E =\u306A\u3089;#\u52D5\u8A5E&@\u57FA\u672C =\u306A\u3089|\u541B\u306A\u3089\u3001\u3067\u304D\u308B\u3002|Si eres t\xFA, puedes.
to-cond|4|\uFF5E\u3068|cuando\u2026 / si\u2026 (siempre)|Resultado autom\xE1tico o habitual.|#\u52D5\u8A5E&@\u57FA\u672C \u3068&#\u63A5\u7D9A\u52A9\u8A5E|\u30DC\u30BF\u30F3\u3092\u62BC\u3059\u3068\u3001\u958B\u304F\u3002|Si presionas el bot\xF3n, se abre.
noni|4|\uFF5E\u306E\u306B|aunque\u2026 / a pesar de que\u2026|Contraste con sorpresa o frustraci\xF3n.|\u306E\u306B|\u7D04\u675F\u3057\u305F\u306E\u306B\u3001\u6765\u306A\u304B\u3063\u305F\u3002|Aunque lo prometi\xF3, no vino.
node|4|\uFF5E\u306E\u3067|porque\u2026 / como\u2026|Causa expresada con suavidad.|\u306E\u3067|\u71B1\u304C\u3042\u308B\u306E\u3067\u3001\u4F11\u307F\u307E\u3059\u3002|Como tengo fiebre, descansar\xE9.
kamo|4|\uFF5E\u304B\u3082\u3057\u308C\u306A\u3044|puede que\u2026 / quiz\xE1s\u2026|Posibilidad. Al hablar se acorta a \uFF5E\u304B\u3082.|\u304B\u3082|\u5F7C\u306F\u6765\u306A\u3044\u304B\u3082\u3057\u308C\u306A\u3044\u3002|Puede que \xE9l no venga.
hazu|4|\uFF5E\u306F\u305A|deber\xEDa\u2026 / se supone que\u2026|Expectativa basada en razones.|\u306F\u305A|\u3082\u3046\u7740\u3044\u305F\u306F\u305A\u3060\u3002|Ya deber\xEDa haber llegado.
sou-look|4|\uFF5E\u305D\u3046|parece que\u2026 (a simple vista)|Impresi\xF3n visual: ra\xEDz + \u305D\u3046.|#\u52D5\u8A5E&@\u9023\u7528 =\u305D\u3046;#\u5F62\u5BB9\u8A5E&@\u30AC\u30EB =\u305D\u3046|\u3053\u306E\u30B1\u30FC\u30AD\u306F\u7F8E\u5473\u3057\u305D\u3046\u3002|Este pastel se ve rico.
sou-hear|4|\uFF5E\u305D\u3046\u3060|dicen que\u2026|Informaci\xF3n o\xEDda: forma simple + \u305D\u3046\u3060.|#\u52D5\u8A5E&@\u57FA\u672C =\u305D\u3046;=\u305F =\u305D\u3046;#\u5F62\u5BB9\u8A5E&@\u57FA\u672C =\u305D\u3046|\u660E\u65E5\u306F\u96EA\u304C\u964D\u308B\u305D\u3046\u3060\u3002|Dicen que ma\xF1ana nieva.
you-da|4|\uFF5E\u3088\u3046\u3060 / \uFF5E\u307F\u305F\u3044|parece que\u2026 / como\u2026|Suposici\xF3n o comparaci\xF3n. \u307F\u305F\u3044 es m\xE1s informal.|/(?<![\u304C\u3092])\u307F\u305F\u3044/;\u3088\u3046&#\u540D\u8A5E \u3060|\u3067\u3059|\u306B|\u306A|\u5922\u307F\u305F\u3044\u3060\u3002|Es como un sue\xF1o.
rashii|4|\uFF5E\u3089\u3057\u3044|al parecer\u2026 / t\xEDpico de\u2026|Informaci\xF3n indirecta o cualidad t\xEDpica.|\u3089\u3057\u3044|\u5F7C\u306F\u75C5\u6C17\u3089\u3057\u3044\u3002|Al parecer est\xE1 enfermo.
you-ni-naru|4|\uFF5E\u3088\u3046\u306B\u306A\u308B|llegar a poder\u2026 / empezar a\u2026|Cambio gradual de capacidad o h\xE1bito.|\u3088\u3046 \u306B \u306A\u308B|\u6F22\u5B57\u304C\u8AAD\u3081\u308B\u3088\u3046\u306B\u306A\u3063\u305F\u3002|Llegu\xE9 a poder leer kanji.
you-ni-suru|4|\uFF5E\u3088\u3046\u306B\u3059\u308B|procurar\u2026|Esfuerzo por mantener un h\xE1bito.|\u3088\u3046 \u306B \u3059\u308B|\u65E9\u304F\u8D77\u304D\u308B\u3088\u3046\u306B\u3059\u308B\u3002|Procuro levantarme temprano.
tame-ni|4|\uFF5E\u305F\u3081\u306B|para\u2026 / por\u2026|Objetivo o beneficiario.|\u305F\u3081 \u306B|\u5BB6\u65CF\u306E\u305F\u3081\u306B\u50CD\u304F\u3002|Trabajo por mi familia.
nasai|4|\uFF5E\u306A\u3055\u3044|haz\u2026 (orden suave)|Orden de padres o profesores.|#\u52D5\u8A5E \u306A\u3055\u3044|\u306A\u3055\u308B|\u65E9\u304F\u5BDD\u306A\u3055\u3044\u3002|Acu\xE9state ya.
imperative|4|Imperativo (\uFF5E\u308D / \uFF5E\u3048)|\xA1haz\u2026!|Orden directa y fuerte. Muy com\xFAn en peleas de anime.|#\u52D5\u8A5E&@\u547D\u4EE4|\u65E9\u304F\u9003\u3052\u308D\uFF01|\xA1Huye r\xE1pido!
na-prohib|4|\uFF5E\u306A (prohibici\xF3n)|\xA1no hagas\u2026!|Forma diccionario + \u306A: prohibici\xF3n brusca.|#\u52D5\u8A5E&@\u57FA\u672C =\u306A $|\u3053\u3053\u306B\u6765\u308B\u306A\uFF01|\xA1No vengas aqu\xED!
to-iu|4|\uFF5E\u3068\u3044\u3046|llamado\u2026 / que dice\u2026|Da nombre o contenido.|\u3068 \u3044\u3046|\u8A00\u3046;\u3068\u3044\u3046|\u7530\u4E2D\u3068\u3044\u3046\u4EBA\u3002|Una persona llamada Tanaka.
to-omou|4|\uFF5E\u3068\u601D\u3046|creo que\u2026|Opini\xF3n propia.|\u3068 \u601D\u3046|\u305D\u308C\u306F\u6B63\u3057\u3044\u3068\u601D\u3046\u3002|Creo que eso es correcto.
shi|4|\uFF5E\u3057|y adem\xE1s\u2026|Enumera razones o caracter\xEDsticas.|=\u3057&#\u52A9\u8A5E|\u5B89\u3044\u3057\u3001\u7F8E\u5473\u3057\u3044\u3057\u3001\u6700\u9AD8\u3060\u3002|Es barato, rico, es lo mejor.
kadouka|4|\uFF5E\u304B\u3069\u3046\u304B|si\u2026 o no|Pregunta indirecta.|/\u304B\u3069\u3046\u304B/|\u884C\u304F\u304B\u3069\u3046\u304B\u5206\u304B\u3089\u306A\u3044\u3002|No s\xE9 si ir o no.
yasui|4|\uFF5E\u3084\u3059\u3044 / \uFF5E\u306B\u304F\u3044|f\xE1cil / dif\xEDcil de\u2026|Se une a la ra\xEDz del verbo.|#\u52D5\u8A5E&@\u9023\u7528 \u3084\u3059\u3044|\u306B\u304F\u3044|\u3065\u3089\u3044|\u3053\u306E\u672C\u306F\u8AAD\u307F\u3084\u3059\u3044\u3002|Este libro es f\xE1cil de leer.
hajimeru|4|\uFF5E\u59CB\u3081\u308B / \uFF5E\u51FA\u3059|empezar a\u2026|Inicio de una acci\xF3n.|#\u52D5\u8A5E&@\u9023\u7528 \u59CB\u3081\u308B|\u51FA\u3059|\u306F\u3058\u3081\u308B|\u3060\u3059|\u96E8\u304C\u964D\u308A\u59CB\u3081\u305F\u3002|Empez\xF3 a llover.
owaru|4|\uFF5E\u7D42\u308F\u308B|terminar de\u2026|Fin de una acci\xF3n.|#\u52D5\u8A5E&@\u9023\u7528 \u7D42\u308F\u308B|\u304A\u308F\u308B|\u672C\u3092\u8AAD\u307F\u7D42\u308F\u3063\u305F\u3002|Termin\xE9 de leer el libro.
dake|4|\uFF5E\u3060\u3051|solo\u2026|L\xEDmite, en frases afirmativas.|\u3060\u3051|\u4E00\u3064\u3060\u3051\u304F\u3060\u3055\u3044\u3002|Deme solo uno.
shika|4|\uFF5E\u3057\u304B\uFF5E\u306A\u3044|nada m\xE1s que\u2026|Siempre con verbo negativo.|\u3057\u304B|\u767E\u5186\u3057\u304B\u306A\u3044\u3002|No tengo m\xE1s que cien yenes.
tokoro|4|\uFF5E\u3068\u3053\u308D|estar a punto de / justo ahora|Con diccionario: a punto de; con \u3066\u3044\u308B: en medio de; con \u305F: acabar de.|#\u52D5\u8A5E&@\u57FA\u672C \u3068\u3053\u308D \u3060|\u3067\u3059;=\u305F \u3068\u3053\u308D \u3060|\u3067\u3059|\u4ECA\u51FA\u304B\u3051\u308B\u3068\u3053\u308D\u3060\u3002|Estoy a punto de salir.
bakari|3|\uFF5E\u3070\u304B\u308A|reci\xE9n\u2026 / solo hacer\u2026|Con \u305F: acaba de ocurrir. Con \u3066\u3044\u308B: solo hace eso.|\u3070\u304B\u308A;\u3070\u3063\u304B\u308A|\u65E5\u672C\u306B\u6765\u305F\u3070\u304B\u308A\u3060\u3002|Acabo de llegar a Jap\xF3n.
te-hoshii|3|\uFF5E\u3066\u307B\u3057\u3044|quiero que (t\xFA)\u2026|Deseo de que otra persona haga algo.|\u3066|\u3067 \u307B\u3057\u3044|\u6B32\u3057\u3044|\u3082\u3046\u6CE3\u304B\u306A\u3044\u3067\u307B\u3057\u3044\u3002|Quiero que ya no llores.
koto-ni-suru|3|\uFF5E\u3053\u3068\u306B\u3059\u308B|decidir\u2026|Decisi\xF3n propia.|\u3053\u3068 \u306B \u3059\u308B|\u4F1A\u793E\u3092\u8F9E\u3081\u308B\u3053\u3068\u306B\u3057\u305F\u3002|Decid\xED dejar la empresa.
koto-ni-naru|3|\uFF5E\u3053\u3068\u306B\u306A\u308B|se decidi\xF3 que\u2026 / acaba siendo\u2026|Resultado que no depende solo del hablante.|\u3053\u3068 \u306B \u306A\u308B|\u6765\u6708\u5F15\u3063\u8D8A\u3059\u3053\u3068\u306B\u306A\u3063\u305F\u3002|Se decidi\xF3 que me mudo el pr\xF3ximo mes.
koto-da|3|\uFF5E\u3053\u3068\u306F\u306A\u3044|no hace falta\u2026|No hay necesidad de hacerlo.|#\u52D5\u8A5E&@\u57FA\u672C \u3053\u3068 \u306F =\u306A\u3044|\u5FC3\u914D\u3059\u308B\u3053\u3068\u306F\u306A\u3044\u3002|No hace falta preocuparse.
wake-ga-nai|3|\uFF5E\u308F\u3051\u304C\u306A\u3044|es imposible que\u2026|Negaci\xF3n fuerte de una posibilidad.|\u308F\u3051|\u8A33 \u304C|\u306F|\u3082 =\u306A\u3044;\u308F\u3051|\u8A33 =\u306A\u3044|\u8CA0\u3051\u308B\u308F\u3051\u304C\u306A\u3044\u3002|Es imposible que pierda.
wake-da|3|\uFF5E\u308F\u3051\u3060|con raz\xF3n\u2026 / es decir\u2026|Conclusi\xF3n l\xF3gica.|\u308F\u3051|\u8A33 \u3060|\u3067\u3059;\u308F\u3051 $|\u3060\u304B\u3089\u5BD2\u3044\u308F\u3051\u3060\u3002|Con raz\xF3n hace fr\xEDo.
ni-chigainai|3|\uFF5E\u306B\u9055\u3044\u306A\u3044|sin duda\u2026|Certeza por deducci\xF3n.|\u306B \u9055\u3044 =\u306A\u3044;\u306B \u3061\u304C\u3044 =\u306A\u3044;/\u306B(\u9055\u3044|\u3061\u304C\u3044)(\u306A\u3044|\u3042\u308A\u307E\u305B\u3093)/|\u5F7C\u304C\u72AF\u4EBA\u306B\u9055\u3044\u306A\u3044\u3002|Sin duda \xE9l es el culpable.
te-tamaranai|3|\uFF5E\u3066\u305F\u307E\u3089\u306A\u3044 / \uFF5E\u3066\u3057\u3087\u3046\u304C\u306A\u3044|much\xEDsimo / no aguantar de\u2026|Sensaci\xF3n muy intensa.|\u3066|\u3067 \u305F\u307E\u3089\u306A\u3044;/[\u3066\u3067]\u3057(\u3087\u3046|\u304B\u305F)\u304C?\u306A\u3044/|\u6691\u304F\u3066\u305F\u307E\u3089\u306A\u3044\u3002|No aguanto el calor.
toori|3|\uFF5E\u3068\u304A\u308A|tal como\u2026|De acuerdo con lo dicho o visto.|\u3068\u304A\u308A|\u901A\u308A|\u3069\u304A\u308A&#\u540D\u8A5E|\u79C1\u306E\u8A00\u3046\u3068\u304A\u308A\u306B\u3057\u3066\u3002|Haz tal como digo.
uchi-ni|3|\uFF5E\u3046\u3061\u306B|mientras\u2026 / antes de que\u2026|Aprovechar un estado antes de que cambie.|\u3046\u3061 \u306B|\u71B1\u3044\u3046\u3061\u306B\u98DF\u3079\u3066\u3002|C\xF3melo mientras est\xE1 caliente.
okage|3|\uFF5E\u304A\u304B\u3052\u3067|gracias a\u2026|Causa con buen resultado.|\u304A\u304B\u3052|\u304A\u852D|\u304A\u9670|\u541B\u306E\u304A\u304B\u3052\u3067\u52DD\u3063\u305F\u3002|Ganamos gracias a ti.
sei|3|\uFF5E\u305B\u3044\u3067|por culpa de\u2026|Causa con mal resultado.|\u305B\u3044 \u3067|\u3060|\u306B|\u4FFA\u306E\u305B\u3044\u3067\u8CA0\u3051\u305F\u3002|Perdimos por mi culpa.
ni-tsuite|3|\uFF5E\u306B\u3064\u3044\u3066|sobre\u2026, acerca de\u2026|Tema del que se habla.|\u306B\u3064\u3044\u3066;\u306B \u3064\u3044|\u3064\u304F \u3066|\u65E5\u672C\u306E\u6B74\u53F2\u306B\u3064\u3044\u3066\u8A71\u3059\u3002|Hablo sobre la historia de Jap\xF3n.
ni-yotte|3|\uFF5E\u306B\u3088\u3063\u3066|seg\xFAn\u2026 / por medio de\u2026|Medio, causa o variaci\xF3n.|\u306B\u3088\u3063\u3066;\u306B \u3088\u308B \u3066;\u306B\u3088\u308A;/\u306B\u3088(\u3063\u3066|\u308A|\u308C\u3070|\u308B\u3068)/|\u4EBA\u306B\u3088\u3063\u3066\u9055\u3046\u3002|Es distinto seg\xFAn la persona.
toshite|3|\uFF5E\u3068\u3057\u3066|como, en calidad de\u2026|Rol o funci\xF3n.|\u3068\u3057\u3066|\u53CB\u9054\u3068\u3057\u3066\u8A00\u3046\u3002|Te lo digo como amigo.
ni-totte|3|\uFF5E\u306B\u3068\u3063\u3066|para\u2026 (desde su punto de vista)|Valoraci\xF3n desde una persona.|\u306B\u3068\u3063\u3066;/\u306B\u3068\u3063\u3066/|\u79C1\u306B\u3068\u3063\u3066\u5927\u5207\u306A\u4EBA\u3002|Una persona importante para m\xED.
hodo|3|\uFF5E\u307B\u3069|tanto que\u2026 / tanto como\u2026|Grado o comparaci\xF3n.|\u307B\u3069|\u6B7B\u306C\u307B\u3069\u75B2\u308C\u305F\u3002|Estoy muerto de cansancio.
sae|3|\uFF5E\u3055\u3048|incluso\u2026 / con tal de que\u2026|Ejemplo extremo. Con \u3070: basta con.|\u3055\u3048|\u541B\u3055\u3048\u3044\u308C\u3070\u3044\u3044\u3002|Basta con que est\xE9s t\xFA.
kuse|3|\uFF5E\u304F\u305B\u306B|a pesar de que\u2026 (reproche)|Cr\xEDtica al comportamiento.|\u304F\u305B \u306B|\u77E5\u3063\u3066\u3044\u308B\u304F\u305B\u306B\u8A00\u308F\u306A\u3044\u3002|Lo sabe, y aun as\xED no lo dice.
teki|3|\uFF5E\u3063\u3051|\xBFera que\u2026?|El hablante intenta recordar.|\u3063\u3051|\u4ECA\u65E5\u306F\u4F55\u66DC\u65E5\u3060\u3063\u3051\u3002|\xBFQu\xE9 d\xEDa era hoy?
tte|3|\uFF5E\u3063\u3066|dicen que\u2026 / eso de\u2026|Cita o tema, informal.|=\u3063\u3066&#\u52A9\u8A5E|\u5F7C\u306F\u6765\u306A\u3044\u3063\u3066\u3002|Dice que no viene.
nante|3|\uFF5E\u306A\u3093\u3066|algo como\u2026 (sorpresa o desprecio)|Muestra emoci\xF3n ante lo dicho.|\u306A\u3093\u3066;=\u306A\u3093\u304B&#\u52A9\u8A5E|\u8CA0\u3051\u308B\u306A\u3093\u3066\u4FE1\u3058\u3089\u308C\u306A\u3044\u3002|No puedo creer que haya perdido.
mama|3|\uFF5E\u307E\u307E|tal como estaba\u2026|Un estado se mantiene sin cambios.|\u307E\u307E|\u96FB\u6C17\u3092\u3064\u3051\u305F\u307E\u307E\u5BDD\u305F\u3002|Me dorm\xED con la luz encendida.
zu-ni|3|\uFF5E\u305A\u306B|sin hacer\u2026|Equivale a \uFF5E\u306A\u3044\u3067, m\xE1s formal.|#\u52D5\u8A5E =\u305A \u306B;#\u52D5\u8A5E =\u305A|\u4F55\u3082\u8A00\u308F\u305A\u306B\u5E30\u3063\u305F\u3002|Se fue sin decir nada.
beki|3|\uFF5E\u3079\u304D|deber (moral)|Lo correcto seg\xFAn el hablante.|\u3079\u304D;=\u3079\u304D|\u7D04\u675F\u306F\u5B88\u308B\u3079\u304D\u3060\u3002|Las promesas deben cumplirse.
mono-ka|2|\uFF5E\u3082\u306E\u304B / \uFF5E\u3082\u3093\u304B|\xA1jam\xE1s\u2026!|Negaci\xF3n emocional fuerte.|\u3082\u306E|\u3082\u3093 =\u304B|\u8CA0\u3051\u308B\u3082\u306E\u304B\uFF01|\xA1Jam\xE1s perder\xE9!
mono|2|\uFF5E\u3082\u306E / \uFF5E\u3082\u3093|es que\u2026 (excusa)|Da una raz\xF3n con tono personal o infantil.|#\u52A9\u52D5\u8A5E|#\u5F62\u5BB9\u8A5E =\u3082\u3093|=\u3082\u306E $|\u3060\u3063\u3066\u3001\u6016\u3044\u3093\u3060\u3082\u3093\u3002|Es que me da miedo.
shikanai|2|\uFF5E\u3057\u304B\u306A\u3044|no queda m\xE1s que\u2026|\xDAnica opci\xF3n.|#\u52D5\u8A5E&@\u57FA\u672C \u3057\u304B =\u306A\u3044|\u3084\u308B\u3057\u304B\u306A\u3044\u3002|No queda m\xE1s que hacerlo.
kagiri|2|\uFF5E\u9650\u308A|mientras\u2026 / hasta donde\u2026|L\xEDmite o condici\xF3n.|\u9650\u308A|\u304B\u304E\u308A|\u751F\u304D\u3066\u3044\u308B\u9650\u308A\u3001\u8AE6\u3081\u306A\u3044\u3002|Mientras viva, no me rendir\xE9.
nuku|2|\uFF5E\u629C\u304F / \uFF5E\u304D\u308B|hacer hasta el final\u2026|Completar algo por completo.|#\u52D5\u8A5E&@\u9023\u7528 \u629C\u304F|\u5207\u308B|\u304D\u308B|\u6700\u5F8C\u307E\u3067\u6226\u3044\u629C\u304F\u3002|Luchar\xE9 hasta el final.
kakeru|2|\uFF5E\u304B\u3051\u308B|estar a medio\u2026|Acci\xF3n empezada o a punto de ocurrir.|/(\u6B7B\u306B|\u8A00\u3044|\u3084\u308A|\u98DF\u3079|\u98F2\u307F|\u8AAD\u307F|\u58CA\u308C|\u5FD8\u308C)\u304B\u3051(\u305F|\u3066|\u308B|\u306E)/|\u6B7B\u306B\u304B\u3051\u305F\u3002|Casi me muero.
eru|2|\uFF5E\u5F97\u308B / \uFF5E\u5F97\u306A\u3044|puede / no puede ocurrir|Posibilidad en estilo formal.|#\u52D5\u8A5E&@\u9023\u7528 \u5F97\u308B;/\u3042\u308A(\u5F97|\u3048)(\u308B|\u306A\u3044)/|\u305D\u3093\u306A\u3053\u3068\u306F\u3042\u308A\u5F97\u306A\u3044\u3002|Eso es imposible.
dokoroka|2|\uFF5E\u3069\u3053\u308D\u304B|lejos de\u2026 / ni siquiera\u2026|La realidad es lo opuesto o peor.|\u3069\u3053\u308D\u304B;\u3069\u3053\u308D|\u4F11\u3080\u3069\u3053\u308D\u304B\u3001\u5BDD\u308B\u6642\u9593\u3082\u306A\u3044\u3002|Lejos de descansar, ni tengo tiempo de dormir.
ni-kansuru|2|\uFF5E\u306B\u95A2\u3059\u308B|relacionado con\u2026|Versi\xF3n formal de \u306B\u3064\u3044\u3066.|\u306B\u95A2\u3059\u308B;\u306B\u95A2\u3057\u3066;/\u306B\u95A2(\u3059\u308B|\u3057\u3066)/|\u4E8B\u4EF6\u306B\u95A2\u3059\u308B\u60C5\u5831\u3002|Informaci\xF3n relacionada con el caso.
ippou|2|\uFF5E\u4E00\u65B9|por un lado\u2026 / cada vez m\xE1s\u2026|Contraste o tendencia.|\u4E00\u65B9|\u7269\u4FA1\u306F\u4E0A\u304C\u308B\u4E00\u65B9\u3060\u3002|Los precios no dejan de subir.
sue-ni|2|\uFF5E\u672B\u306B|despu\xE9s de mucho\u2026|Resultado tras un proceso largo.|\u672B \u306B|\u60A9\u3093\u3060\u672B\u306B\u6C7A\u3081\u305F\u3002|Lo decid\xED despu\xE9s de pensarlo mucho.
ijou|2|\uFF5E\u4EE5\u4E0A\uFF08\u306F\uFF09|ya que\u2026|Como es un hecho, corresponde actuar.|#\u52D5\u8A5E|#\u52A9\u52D5\u8A5E \u4EE5\u4E0A|\u7D04\u675F\u3057\u305F\u4EE5\u4E0A\u3001\u5B88\u308B\u3002|Ya que lo promet\xED, lo cumplo.
zaru-o-enai|2|\uFF5E\u3056\u308B\u3092\u5F97\u306A\u3044|no tener m\xE1s remedio que\u2026|Obligaci\xF3n por las circunstancias.|/\u3056\u308B\u3092(\u5F97|\u3048)/|\u8A8D\u3081\u3056\u308B\u3092\u5F97\u306A\u3044\u3002|No tengo m\xE1s remedio que admitirlo.
mai|1|\uFF5E\u307E\u3044|no pienso\u2026 / seguramente no\u2026|Voluntad o suposici\xF3n negativa, literario.|=\u307E\u3044|\u4E8C\u5EA6\u3068\u884C\u304F\u307E\u3044\u3002|No pienso ir nunca m\xE1s.
ga-hayai-ka|1|\uFF5E\u304C\u65E9\u3044\u304B / \uFF5E\u3084\u5426\u3084|apenas\u2026 / en cuanto\u2026|Una acci\xF3n sigue de inmediato a otra.|/\u304C\u65E9\u3044\u304B|\u3084\u5426\u3084|\u3084\u3044\u306A\u3084/|\u5F7C\u306F\u5E30\u308B\u3084\u5426\u3084\u5BDD\u305F\u3002|En cuanto lleg\xF3, se durmi\xF3.
nagara-mo|1|\uFF5E\u306A\u304C\u3089\u3082|aunque\u2026|Contraste, literario.|\u306A\u304C\u3089 \u3082|\u72ED\u3044\u306A\u304C\u3089\u3082\u697D\u3057\u3044\u5BB6\u3002|Una casa peque\xF1a, pero alegre.
nakushite|1|\uFF5E\u306A\u304F\u3057\u3066|sin\u2026|Sin A no es posible B.|/\u306A\u304F\u3057\u3066/|\u52AA\u529B\u306A\u304F\u3057\u3066\u6210\u529F\u306F\u306A\u3044\u3002|Sin esfuerzo no hay \xE9xito.
taru-mono|1|\uFF5E\u305F\u308B\u8005|alguien que se precie de ser\u2026|Posici\xF3n que exige cierta conducta.|/\u305F\u308B(\u8005|\u3082\u306E)/|\u9A0E\u58EB\u305F\u308B\u8005\u3001\u9003\u3052\u3066\u306F\u306A\u3089\u306C\u3002|Un caballero no debe huir.
gotoki|1|\uFF5E\u3054\u3068\u304D / \uFF5E\u3054\u3068\u304F|como\u2026 / alguien como\u2026|Comparaci\xF3n literaria. Despectivo sobre personas.|\u3054\u3068\u304D|\u5982\u304D|\u3054\u3068\u304F|\u5982\u304F|\u3054\u3068\u3057|\u8CB4\u69D8\u3054\u3068\u304D\u306B\u8CA0\u3051\u306A\u3044\u3002|No perder\xE9 contra alguien como t\xFA.
nu|1|\uFF5E\u306C|no\u2026 (arcaico)|Negaci\xF3n antigua. La usan samur\xE1is y villanos.|#\u52D5\u8A5E =\u306C|\u8A31\u3055\u306C\uFF01|\xA1No lo perdonar\xE9!
kiwamarinai|1|\uFF5E\u6975\u307E\u308A\u306A\u3044|extremadamente\u2026|Grado m\xE1ximo, en general negativo.|/(\u6975|\u304D\u308F)\u307E\u308A\u306A\u3044/|\u5931\u793C\u6975\u307E\u308A\u306A\u3044\u3002|Es extremadamente grosero.
tokoro-de|1|\uFF5E\u305F\u3068\u3053\u308D\u3067|aunque\u2026, no sirve|Hacerlo no cambiar\xEDa el resultado.|=\u305F|=\u3060 \u3068\u3053\u308D \u3067|\u3068\u3053\u308D\u3067|\u4ECA\u66F4\u8B1D\u3063\u305F\u3068\u3053\u308D\u3067\u9045\u3044\u3002|Aunque te disculpes ahora, es tarde.
de-are|1|\uFF5E\u3067\u3042\u308C|sea\u2026 lo que sea|Concesi\xF3n formal.|=\u3067 =\u3042\u308C|\u8AB0\u3067\u3042\u308C\u3001\u8A31\u3055\u306A\u3044\u3002|Sea quien sea, no lo perdonar\xE9.
`;
var GRAMMAR = RAW.trim().split("\n").map((line) => {
  const f = line.split("|");
  const [id, level, form, meaning, note] = f;
  const es = f.pop(), ja = f.pop();
  const pat = f.slice(5).join("|");
  return { id, level: +level, form, meaning, note, ja, es, alts: splitAlts(pat) };
});
function splitAlts(p2) {
  return p2.split(/;(?![^/]*\/(?:;|$))/).map((a) => a.startsWith("/") ? new RegExp(a.slice(1, -1)) : a.trim().split(" ").map((el) => el.split("|").map((x2) => x2.split("&"))));
}
var isEnd = (t) => !t || t.pos === "\u8A18\u53F7";
function matchAtom(x2, t) {
  if (x2 === "$") return isEnd(t);
  if (!t) return false;
  if (x2[0] === "=") return t.surface_form === x2.slice(1);
  if (x2[0] === "#") {
    const p2 = x2.slice(1);
    return t.pos === p2 || t.pos_detail_1 === p2;
  }
  if (x2[0] === "@") return (t.conjugated_form || "").includes(x2.slice(1));
  return t.surface_form === x2 || t.basic_form === x2;
}
var matchEl = (el, t) => el.some((all) => all.every((x2) => matchAtom(x2, t)));
function findGrammar(tokens, text) {
  const pos = [];
  let c = 0;
  for (const t of tokens) {
    pos.push(c);
    c += t.surface_form.length;
  }
  pos.push(c);
  const out = [];
  for (const g of GRAMMAR) {
    let hit = null;
    for (const alt of g.alts) {
      if (alt instanceof RegExp) {
        const m = alt.exec(text);
        if (m) hit = { from: m.index, to: m.index + m[0].length };
      } else for (let i2 = 0; i2 < tokens.length && !hit; i2++)
        if (alt.every((el, k) => matchEl(el, tokens[i2 + k])))
          hit = { from: pos[i2], to: pos[Math.min(i2 + alt.length, tokens.length)] };
      if (hit) break;
    }
    if (hit) out.push({ id: g.id, ...hit });
  }
  return out;
}

// src/lib/db.js
var STORES = { videos: "id", lines: "id", words: "k", grammar: "id", tr: "k", cues: "id" };
var p;
var open = () => p ||= new Promise((ok, no) => {
  const r = indexedDB.open("kotoba", 1);
  r.onupgradeneeded = () => {
    for (const [s, k] of Object.entries(STORES)) {
      const o = r.result.createObjectStore(s, { keyPath: k });
      if (s === "lines") o.createIndex("vid", "vid");
    }
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
var run = async (store, mode, f) => {
  const tx = (await open()).transaction(store, mode);
  return new Promise((ok, no) => {
    const r = f(tx.objectStore(store));
    tx.oncomplete = () => ok(r?.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
};
var get = (s, k) => run(s, "readonly", (o) => o.get(k));
var put = (s, v) => run(s, "readwrite", (o) => o.put(v));
var del = (s, k) => run(s, "readwrite", (o) => o.delete(k));
var linesOf = (vid) => run("lines", "readonly", (o) => o.index("vid").getAll(vid));
async function patch(s, k, f) {
  const v = await get(s, k);
  if (v) {
    Object.assign(v, typeof f === "function" ? f(v) : f);
    await put(s, v);
  }
  return v;
}

// src/lib/audio.js
function segmenter(emit, rate = 16e3, clock = Date.now) {
  let buf = [], lv = [], quiet = 0, floor = 0.01, voiced = 0;
  const flush = (n) => {
    const part = buf.slice(0, n), len = part.reduce((a2, b) => a2 + b.length, 0), a = new Float32Array(len);
    let o = 0;
    for (const p2 of part) {
      a.set(p2, o);
      o += p2.length;
    }
    buf = buf.slice(n);
    lv = lv.slice(n);
    const rest = buf.reduce((x2, b) => x2 + b.length, 0) / rate * 1e3, to = clock() - rest;
    if (voiced * a.length / Math.max(1, len) > 4) emit(a, to - len / rate * 1e3, to);
    voiced = 0;
    quiet = 0;
  };
  return (f) => {
    let e = 0;
    for (const x2 of f) e += x2 * x2;
    e = Math.sqrt(e / f.length);
    floor = e < floor ? floor * 0.9 + e * 0.1 : floor * 0.999 + e * 1e-3;
    const loud = e > Math.max(6e-3, floor * 1.8);
    if (!loud && !voiced) {
      buf.push(f);
      lv.push(e);
      if (buf.length > 3) {
        buf.shift();
        lv.shift();
      }
      return;
    }
    buf.push(f);
    lv.push(e);
    loud ? (voiced++, quiet = 0) : quiet++;
    const dt = f.length / rate, dur = buf.length * dt;
    if (dur > 1 && quiet * dt >= 0.4) flush(buf.length);
    else if (dur >= 7) {
      const s = Math.floor(lv.length * 0.6);
      let k = s;
      for (let i2 = s; i2 < lv.length; i2++) if (lv[i2] < lv[k]) k = i2;
      flush(k + 1);
    }
  };
}

// src/lib/subs.js
function decodeSubs(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 255 && b[1] === 254) return new TextDecoder("utf-16le").decode(b);
  if (b[0] === 254 && b[1] === 255) return new TextDecoder("utf-16be").decode(b);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    return new TextDecoder("shift_jis").decode(b);
  }
}
function episodeOf(name) {
  const n = name.replace(/\.[^.]+$/, "").replace(/\[[^\]]*\]|\([^)]*\)|\{[^}]*\}/g, " ").replace(/\b(2160|1080|720|480)p\b|\bx26[45]\b|\bHEVC\b|\bAAC[\d.]*\b/gi, " ").replace(/(\d)v\d\b/g, "$1");
  const m = /S\d{1,2}\s*E(\d{1,4})/i.exec(n) || /第\s*(\d{1,4})\s*[話话回]/.exec(n) || /\b(?:E|EP|Episode|Episodio|Cap[ií]tulo)\s*\.?\s*(\d{1,4})\b/i.exec(n);
  if (m) return +m[1];
  const nums = n.match(/(?<![\dA-Za-z])\d{1,3}(?![\dA-Za-z])/g);
  return nums ? +nums.at(-1) : null;
}

// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i2 = 1; i2 < a.length; ++i2) {
    if (a[i2] > m)
      m = a[i2];
  }
  return m;
};
var bits = function(d, p2, m) {
  var o = p2 / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p2 & 7) & m;
};
var bits16 = function(d, p2) {
  var o = p2 / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p2 & 7);
};
var shft = function(p2) {
  return (p2 + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
  var noBuf = !buf, fst = st.i;
  var resize = noBuf || fst != 2;
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  if (!sl || final && !lm)
    return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i2 = 0; i2 < hcLen; ++i2) {
          clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i2 = 0; i2 < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i2++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i2++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i2 = sym - 257, b = fleb[i2];
          add = bits(dat, pos, (1 << b) - 1) + fl[i2];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final && (resize || bt < buf.length));
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var et = /* @__PURE__ */ new u8(0);
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i2 = 0; ; ) {
    var c = d[i2++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i2 + eb > d.length)
      return { s: r, r: slc(d, i2 - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
  }
};
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i2 = 0; i2 < dat.length; i2 += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var dzs = function(d, u, c) {
  return u ? strFromU8(d) : c ? c(d) : strFromU8(d, true);
};
var rzd = function(e) {
  return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
};
var zh = function(d, b, c) {
  var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = dzs(d.subarray(b + 46, b + 46 + fnl), b2(d, b + 8) & 2048, c), es = b + 46 + fnl;
  var _a2 = z64hs(d, es, efl, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
  return [b2(d, b + 10), rzd(b4(d, b + 12)), sc, su, fn, es + efl + b2(d, b + 32), b4(d, b + 38), off];
};
var z64hs = function(d, b, l, sc, su, off) {
  var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
  var nf = nsc + nsu + noff;
  if (nf) {
    for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
      if (b2(d, b) == 1) {
        return [
          nsc ? b8(d, b + 4 + 8 * nsu) : sc,
          nsu ? b8(d, b + 4) : su,
          noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
          1
        ];
      }
    }
  }
  return [sc, su, off, 0];
};
function unzipSync(data, opts) {
  var files = /* @__PURE__ */ Object.create(null);
  var l = data.length;
  var e = l - 22;
  for (; b4(data, e) != 101010256; --e) {
    if (e < 0 || l - e > 65558)
      err(13);
  }
  ;
  var c = b2(data, e + 8);
  var o = b4(data, e + 16);
  if (b4(data, e - 20) == 117853008) {
    var ze = b8(data, e - 12);
    if (b4(data, ze) == 101075792) {
      c = b4(data, ze + 32);
      o = b8(data, ze + 48);
    }
  }
  if (!c)
    return files;
  var fltr = opts && opts.filter;
  var fnd = opts && opts.filenameDecoder;
  for (var i2 = 0; i2 < c; ++i2) {
    var _a2 = zh(data, o, fnd), c_1 = _a2[0], mtm = _a2[1], sc = _a2[2], su = _a2[3], fn = _a2[4], no = _a2[5], ea = _a2[6], off = _a2[7], b = slzh(data, off);
    o = no;
    if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
      err(13);
    if (!fltr || fltr({
      name: fn,
      compression: c_1,
      mtime: mtm,
      attrs: ea,
      size: sc,
      originalSize: su
    })) {
      if (!c_1)
        files[fn] = slc(data, b, b + sc);
      else if (c_1 == 8)
        files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_1);
    }
  }
  return files;
}

// src/lib/update.js
var REPO = "minninaa/Kotoba-extension";
var RAW2 = `https://raw.githubusercontent.com/${REPO}/main/extension/manifest.json`;
var ZIP = `https://github.com/${REPO}/archive/refs/heads/main.zip`;
var idb = () => new Promise((ok, no) => {
  const r = indexedDB.open("kotoba-upd", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("kv");
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
var kv = async (k, v) => {
  const d = await idb();
  return new Promise((ok, no) => {
    const t = d.transaction("kv", v === void 0 ? "readonly" : "readwrite"), s = t.objectStore("kv"), q = v === void 0 ? s.get(k) : s.put(v, k);
    t.oncomplete = () => ok(q.result);
    t.onerror = () => no(t.error);
  });
};
var savedFolder = () => kv("dir");
async function kotobaFolder(dir) {
  const read = async (d) => {
    try {
      return JSON.parse(await (await (await d.getFileHandle("manifest.json")).getFile()).text());
    } catch {
      return null;
    }
  };
  let m = await read(dir);
  if (!m) {
    try {
      const sub = await dir.getDirectoryHandle("extension");
      if (m = await read(sub)) dir = sub;
    } catch {
    }
  }
  if (m?.short_name !== "Kotoba") throw new Error("Esa carpeta no es la de Kotoba. Elige la carpeta que cargaste en la p\xE1gina de extensiones (la que tiene manifest.json).");
  return dir;
}
async function canWrite(dir, ask) {
  const o = { mode: "readwrite" };
  return await dir.queryPermission(o) === "granted" || ask && await dir.requestPermission(o) === "granted";
}
async function apply(dir, step = () => {
}) {
  step("Descargando la versi\xF3n nueva desde GitHub\u2026");
  const r = await fetch(ZIP, { cache: "no-store" });
  if (!r.ok) throw new Error(`No se pudo descargar la actualizaci\xF3n (error ${r.status}).`);
  const all = unzipSync(new Uint8Array(await r.arrayBuffer()), { filter: (f) => /^[^/]+\/extension\/.+[^/]$/.test(f.name) });
  const files = Object.entries(all).map(([n, d]) => [n.replace(/^[^/]+\/extension\//, ""), d]);
  const man = files.find(([n]) => n === "manifest.json");
  if (!man || JSON.parse(new TextDecoder().decode(man[1])).short_name !== "Kotoba" || files.length < 20) throw new Error("El paquete descargado no parece v\xE1lido; no se cambi\xF3 nada.");
  dir = await kotobaFolder(dir);
  let k = 0;
  for (const [path, data] of files) {
    const parts = path.split("/"), name = parts.pop();
    let d = dir;
    for (const p2 of parts) d = await d.getDirectoryHandle(p2, { create: true });
    const w = await (await d.getFileHandle(name, { create: true })).createWritable();
    await w.write(data);
    await w.close();
    if (++k % 10 === 0) step(`Instalando: ${k} de ${files.length} archivos\u2026`);
  }
  step("Listo. Reiniciando Kotoba\u2026");
}

// src/engine.js
var D;
var K;
var dictReady = (async () => {
  const [d, k] = await Promise.all(["data/dict.tsv", "data/kanji.tsv"].map((u) => fetch(u).then((r) => r.text())));
  const main = /* @__PURE__ */ new Map(), idx = /* @__PURE__ */ new Map(), add = (w, e) => {
    const a = idx.get(w);
    a ? a.includes(e) || a.push(e) : idx.set(w, [e]);
  };
  for (const line of d.split("\n")) {
    const key = line.slice(0, line.indexOf("	"));
    main.set(key, line);
    const f = line.split("	", 3);
    add(key.replace(/（.*?）/, ""), key);
    if (f[1]) for (const a of f[1].split("|")) add(a, key);
    for (const a of f[2].split("|")) add(a, key);
  }
  D = { main, idx };
  K = new Map(k.split("\n").map((l) => {
    const [c, strokes, lv, freq, on, kun, es, en] = l.split("	");
    return [c, { c, strokes: +strokes, lv: +lv || 0, freq: +freq || 0, on, kun, es, en }];
  }));
})();
function entry(key) {
  const l = D.main.get(key);
  if (!l) return null;
  const [k, alt, r, pos, lv, rank, es, en] = l.split("	");
  return { k, w: k.replace(/（.*?）/, ""), alt: alt ? alt.split("|") : [], r: r.split("|"), pos: pos.split("|"), lv: +lv || 0, rank: +rank || 0, es, en };
}
function lookup(word2, reading) {
  const c = (D.idx.get(word2) || []).map(entry);
  if (!c.length) return null;
  const kana = !hasKanji(word2), score = (e) => (reading && e.r.some((r) => toHira(r) === toHira(reading)) ? 0 : 3e5) + (kana && hasKanji(e.w) ? 15e3 : 0) + (e.w === word2 || e.alt.includes(word2) ? 0 : 4e3) + (e.rank || 1e5) - (e.es ? 2e3 : 0);
  return c.sort((a, b) => score(a) - score(b))[0];
}
var GT = "https://translate.googleapis.com/translate_a/single";
async function google(text, sl) {
  const body = new URLSearchParams({ client: "gtx", sl, tl: "es", dt: "t", q: text });
  const r = await fetch(body.toString().length < 1800 ? `${GT}?${body}` : GT, body.toString().length < 1800 ? {} : { method: "POST", body });
  if (!r.ok) throw new Error(r.status === 429 ? "El traductor pidi\xF3 una pausa por exceso de consultas. Prueba en unos minutos." : `El traductor respondi\xF3 con error ${r.status}.`);
  return (await r.json())[0].map((x2) => x2[0] || "").join("");
}
async function translate(texts, sl = "ja") {
  const out = new Array(texts.length), todo = [];
  await Promise.all(texts.map(async (t, i2) => {
    const key = t.replace(/\s*\n\s*/g, " ").trim();
    if (!key) return void (out[i2] = "");
    const c = await get("tr", `${sl}:${key}`);
    c ? out[i2] = c.v : todo.push({ i: i2, key });
  }));
  for (let a = 0; a < todo.length; a += 20) {
    const part = todo.slice(a, a + 20);
    let res = (await google(part.map((x2) => x2.key).join("\n"), sl)).trim().split("\n").map((x2) => x2.trim());
    if (res.length !== part.length) res = await Promise.all(part.map((x2) => google(x2.key, sl).then((r) => r.trim())));
    await Promise.all(part.map((x2, n) => {
      out[x2.i] = res[n];
      return res[n] && put("tr", { k: `${sl}:${x2.key}`, v: res[n] });
    }));
  }
  return out;
}
async function fillEs(items) {
  const need = items.filter((x2) => x2 && !x2.es && x2.en);
  try {
    const r = await translate(need.map((x2) => x2.en.split("; ").slice(0, 4).join("; ")), "en");
    need.forEach((x2, i2) => {
      x2.es = r[i2];
      x2.auto = true;
    });
  } catch {
  }
  return items;
}
var tokReady = new Promise((ok, no) => import_kuromoji.default.builder({ dicPath: "vendor/kuromoji" }).build((e, t) => e ? no(e) : ok(t)));
tokReady.catch(() => {
});
async function analyze(text, full) {
  const [tk] = await Promise.all([tokReady, dictReady]);
  text = text.replace(/\s*\n\s*/g, " ").trim();
  const tokens = tk.tokenize(text), words = groupTokens(tokens, (w) => D.idx.has(w));
  for (const w of words) if (!w.punct) {
    const x2 = lookup(w.base, w.br) || (w.name ? null : lookup(w.s));
    if (x2) Object.assign(w, { k: x2.k, lv: w.particle || /^cópula/.test(w.pos) ? 5 : x2.lv, rank: x2.rank, es: x2.es, en: x2.en, dr: x2.r[0], cls: clsOf(x2) });
    else Object.assign(w, { k: w.base, lv: 0, rank: 0, es: w.name ? `${w.pos[0].toUpperCase()}${w.pos.slice(1)}: ${cap(w.romaji)}` : "", en: "", dr: w.br || w.r });
  }
  const grammar = findGrammar(tokens, text);
  if (!full) return { text, words, grammar };
  const [, es] = await Promise.all([fillEs(words.filter((w) => !w.punct)), translate([text]).then((r) => r[0], (e) => ({ error: e.message }))]);
  await Promise.all([...words.filter((w) => !w.punct).map(async (w) => {
    w.fav = !!(await get("words", w.k))?.fav;
  }), ...grammar.map(async (g) => {
    g.fav = !!(await get("grammar", g.id))?.fav;
  })]);
  return { text, words, grammar, es: es?.error ? "" : es, trError: es?.error, kanji: await kanjiOf(text) };
}
var clsOf = (e) => e.pos.find((p2) => /^(v1|v5|vk|vs-|adj-i)/.test(p2)) || "";
var cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : "";
async function kanjiOf(text) {
  await dictReady;
  return fillEs([...new Set(text)].filter((c) => K.has(c)).map((c) => ({ ...K.get(c) })));
}
async function word(k) {
  await dictReady;
  const e = entry(k) || lookup(k) || { k, w: k, alt: [], r: [k], pos: [], lv: 0, rank: 0, es: "", en: "" };
  await fillEs([e]);
  return { ...e, cls: clsOf(e), kanji: await kanjiOf(e.w + e.alt.join("")), saved: await get("words", e.k) };
}
async function search(q) {
  await dictReady;
  q = q.trim();
  if (!q) return [];
  const hits = new Set(D.idx.get(q) || []), ja = isJa(q), low = q.toLowerCase(), hq = toHira(q);
  if (ja) for (const [w, ks] of D.idx) {
    if (hits.size > 300) break;
    if (toHira(w).startsWith(hq)) ks.forEach((k) => hits.add(k));
  }
  else for (const [k, l] of D.main) {
    if (hits.size > 300) break;
    const f = l.split("	");
    if (f[6].toLowerCase().includes(low) || low.length > 2 && romaji(f[2].split("|")[0]).startsWith(low)) hits.add(k);
  }
  return [...hits].map(entry).sort((a, b) => (a.rank || 1e6) - (b.rank || 1e6)).slice(0, 60);
}
async function lyrics({ title, artist, album, dur }) {
  const ask = async (path, q) => {
    const r = await fetch(`https://lrclib.net/api/${path}?${new URLSearchParams(q)}`);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`El servicio de letras respondi\xF3 con error ${r.status}.`);
    return r.json();
  };
  const text = (x2) => x2?.syncedLyrics || x2?.plainLyrics || "", good = (x2) => /[ぁ-んァ-ヶ]/.test(text(x2));
  const found = [];
  if (artist && dur) found.push(await ask("get", { track_name: title, artist_name: artist, album_name: album || "", duration: Math.round(dur) }));
  if (!found.some((x2) => good(x2) && x2.syncedLyrics)) found.push(...await ask("search", artist ? { track_name: title, artist_name: artist } : { q: title }) || []);
  if (!found.some(good)) found.push(...await ask("search", { q: `${title} ${artist || ""}`.trim() }) || []);
  const rank = (x2) => (x2.syncedLyrics ? 0 : 1e3) + Math.abs((x2.duration || 0) - (dur || x2.duration || 0));
  const best = found.filter(good).sort((a, b) => rank(a) - rank(b))[0];
  return best ? { text: text(best), synced: !!best.syncedLyrics } : { none: true, other: found.some((x2) => text(x2)) };
}
async function lyricsSearch({ q }) {
  const r = await fetch(`https://lrclib.net/api/search?${new URLSearchParams({ q })}`);
  if (!r.ok) throw new Error(`El servicio de letras respondi\xF3 con error ${r.status}.`);
  const all = await r.json(), ja = all.filter((x2) => /[ぁ-んァ-ヶ]/.test(x2.syncedLyrics || x2.plainLyrics || ""));
  return { other: all.length - ja.length, items: ja.slice(0, 40).map((x2) => ({ id: x2.id, title: x2.trackName, artist: x2.artistName, album: x2.albumName, dur: x2.duration, synced: !!x2.syncedLyrics, text: x2.syncedLyrics || x2.plainLyrics })) };
}
var saving = Promise.resolve();
var save = (m) => saving = saving.catch(() => {
}).then(() => doSave(m));
async function doSave({ video, line }) {
  const now = Date.now(), old = await get("videos", video.id);
  const v = { created: now, lines: 0, ...old, ...Object.fromEntries(Object.entries(video).filter(([, x2]) => x2 != null && x2 !== "")), seen: now };
  if (old?.edited) for (const k of ["kind", "series", "season", "episode", "title", "channel", "artist", "album"]) v[k] = old[k];
  if (old?.thumb && !video.thumb) v.thumb = old.thumb;
  let fresh = false;
  if (line) {
    const id = `${video.id}|${line.ja}`, prev = await get("lines", id);
    if (!prev) {
      fresh = true;
      const a = await analyze(line.ja);
      const ws = a.words.filter((w) => !w.punct && isJa(w.s));
      await put("lines", { id, vid: video.id, at: now, fav: false, ...line, words: [...new Set(ws.map((w) => w.k))], grammar: a.grammar.map((g) => g.id), lv: Math.min(6, ...ws.map((w) => w.lv || 6)) });
      for (const w of ws) await bump("words", "k", w.k, video.id, now, { w: w.name || !entry(w.k) ? w.base : entry(w.k).w, r: w.dr, pos: w.pos, lv: w.lv, rank: w.rank, es: w.es, en: w.en, name: w.name, sc: scriptOf(w.base) });
      for (const g of a.grammar) await bump("grammar", "id", g.id, video.id, now, {});
      v.lines++;
    } else if (line.es && !prev.es) await put("lines", { ...prev, es: line.es });
  }
  await put("videos", v);
  return { fresh };
}
async function bump(store, key, k, vid, now, info) {
  const o = await get(store, k) || { [key]: k, n: 0, vids: {}, first: now, fav: false, known: false };
  o.n++;
  o.last = now;
  o.vids[vid] = (o.vids[vid] || 0) + 1;
  await put(store, { ...info, ...o });
}
var makeWorker = (onProgress) => {
  let w, n = 0;
  const wait = /* @__PURE__ */ new Map();
  return (op, arg, transfer = []) => new Promise((ok, no) => {
    if (!w) {
      w = new Worker("ml.js", { type: "module" });
      w.onmessage = ({ data }) => {
        if (data.progress != null) return onProgress?.(data);
        const p2 = wait.get(data.id);
        wait.delete(data.id);
        data.err ? p2.no(new Error(data.err)) : p2.ok(data.ok);
      };
      w.onerror = (e) => {
        for (const p2 of wait.values()) p2.no(new Error(e.message || "El modelo no pudo iniciarse"));
        wait.clear();
        w.terminate();
        w = null;
      };
    }
    wait.set(++n, { ok, no });
    w.postMessage({ id: n, op, arg }, transfer);
  });
};
var ocrWorker = makeWorker();
var KIND = [
  [/^(〒|0\d{1,4}[-‐ー–(（ ]\d{1,4}[-‐ー–)） ]\d{3,4}$)|^(tel|電話)[:：]?/i, "Tel\xE9fono"],
  [/止まれ|徐行|一方通行|駐車|進入禁止|通行止|横断|速度|制限/, "Se\xF1al de tr\xE1nsito"],
  [/バス停|停留所|のりば|乗り場|行き$|駅|番線|ホーム|改札|方面|線$|発車|空港/, "Transporte"],
  [/禁止|注意|危険|禁煙|立入|触るな|警告/, "Advertencia"],
  [/入口|出口|非常口|受付|トイレ|お手洗|案内|階$|エレベーター|会計/, "Indicaci\xF3n"],
  [/[¥￥円]|割引|半額|セール|無料|限定|新発売|発売|募集|キャンペーン|開催/, "Anuncio"],
  [/営業|定休|準備中|パン|ベーカリー|薬局|書店|食堂|居酒屋|ラーメン|寿司|カフェ|喫茶|酒場|商店|美容|弁当|[ぁ-ん一-龯ァ-ヶー](屋|店)$/, "Tienda"]
];
function mergeLines(lines) {
  const out = [], ar = lines[0]?.ar || 1.78;
  for (const l of [...lines].sort((a, b) => a.y - b.y)) {
    const p2 = !l.vertical && out.find((b) => !b.vertical && l.y - (b.y + b.h) < l.h * 0.35 && l.y - (b.y + b.h) > -l.h * 0.6 && Math.abs(l.h - b.lh) < b.lh * 0.25 && Math.abs(l.x - b.x) * ar < l.h * 0.6);
    if (p2) {
      p2.text += l.text;
      p2.rows++;
      const r = Math.max(p2.x + p2.w, l.x + l.w);
      p2.x = Math.min(p2.x, l.x);
      p2.w = r - p2.x;
      p2.h = l.y + l.h - p2.y;
    } else out.push({ ...l, lh: l.h, rows: 1 });
  }
  return out;
}
function looksLikeChat(b) {
  const time = b.filter((x2) => /^(既読\s*)?(午前|午後)?\s*\d{1,2}[:：]\d{2}$/.test(x2.text)).length, read = b.some((x2) => /既読|オンライン|入力中|メッセージ/.test(x2.text));
  const msgs = b.filter((x2) => isJa(x2.text) && !/^(既読|午前|午後)/.test(x2.text)).length;
  return msgs >= 2 && (time >= 2 || read && time >= 1 || read && msgs >= 3);
}
async function ocr({ url, crop, max: max2 }) {
  const blob = await (await fetch(url)).blob(), r = await ocrWorker("ocr", { blob, crop, max: max2 });
  if (r.black) return { black: true, items: [] };
  const all = mergeLines(r.lines), chat = looksLikeChat(all);
  const items = all.filter((b) => isJa(b.text) || KIND[0][0].test(b.text));
  const an = await Promise.all(items.map((b) => analyze(b.text)));
  items.forEach((b, i2) => {
    const ws = an[i2].words.filter((w) => !w.punct);
    b.kind = KIND.find(([re]) => re.test(b.text))?.[1] || (ws.some((w) => w.name) && ws.every((w) => w.name || w.pos === "sufijo") ? "Nombre" : "Texto");
    if (chat && !["Tel\xE9fono"].includes(b.kind)) b.kind = "Chat";
    if (ws.length === 1) b.es = entry(b.text)?.es || ws[0].es;
    if (b.kind === "Tel\xE9fono" && !isJa(b.text)) b.es = "N\xFAmero de tel\xE9fono";
  });
  let error;
  const need = items.filter((b) => !b.es);
  try {
    const t = await translate(need.map((b) => b.text));
    need.forEach((b, i2) => {
      b.es = t[i2];
    });
  } catch (e) {
    error = e.message;
  }
  return { items, chat, error };
}
var live = null;
var tell = (tabId, m) => chrome.runtime.sendMessage({ to: "bg", op: "toTab", tabId, m }).catch(() => {
});
async function asrStart({ streamId, tabId, model, host, language, silent }) {
  asrStop();
  const me = live = { tabId, busy: 0, stopped: false };
  const status = (s) => tell(tabId, { op: "asr", ...s });
  const stream = me.stream = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId } } });
  if (!silent) {
    me.play = new AudioContext();
    me.play.createMediaStreamSource(stream).connect(me.play.destination);
  }
  stream.getAudioTracks()[0].onended = () => {
    if (live === me) {
      asrStop();
      status({ state: "off" });
    }
  };
  me.run = makeWorker((p2) => status({ state: "loading", progress: p2.progress, mb: p2.mb }));
  status({ state: "loading" });
  me.run("load", { model, host }).then(async () => {
    if (me.stopped) return;
    me.ctx = new AudioContext({ sampleRate: 16e3 });
    await me.ctx.audioWorklet.addModule("worklet.js");
    const node = new AudioWorkletNode(me.ctx, "tap", { numberOfOutputs: 0 });
    me.ctx.createMediaStreamSource(stream).connect(node);
    const seg = segmenter(async (audio, from, to) => {
      if (me.busy >= 3) return status({ state: "slow" });
      me.busy++;
      try {
        const { text } = await me.run("asr", { audio, model, host, language }, [audio.buffer]);
        if (text && !me.stopped) status({ state: "line", text, from, to });
      } catch (e) {
        status({ state: "error", error: e.message });
      } finally {
        me.busy--;
      }
    });
    node.port.onmessage = (e) => seg(e.data);
    status({ state: "on" });
  }).catch((e) => {
    if (live === me) {
      asrStop();
      status({ state: "error", error: "No se pudo cargar el modelo de voz: " + e.message });
    }
  });
}
function asrStop() {
  if (!live) return;
  const l = live;
  live = null;
  l.stopped = true;
  l.stream?.getTracks().forEach((t) => t.stop());
  l.play?.close();
  l.ctx?.close();
}
var tts;
var translating = /* @__PURE__ */ new Set();
var fileTab;
var filing = /* @__PURE__ */ new Set();
var fileAsr = makeWorker((p2) => fileTab && tell(fileTab, { op: "asr", state: "loading", progress: p2.progress, mb: p2.mb }));
async function runFile({ url, video, tabId, model, host }) {
  if (filing.has(video.id)) return;
  filing.add(video.id);
  fileTab = tabId;
  const say = (s) => tell(tabId, { op: "full", vid: video.id, ...s });
  try {
    say({ state: "download" });
    const r = await fetch(url);
    if (!r.ok) throw new Error(`No pude descargar el audio (error ${r.status}).`);
    const ab = await new OfflineAudioContext(1, 1, 16e3).decodeAudioData(await r.arrayBuffer());
    const n = ab.numberOfChannels, len = ab.length, pcm = new Float32Array(len + 8e3);
    for (let c = 0; c < n; c++) {
      const d = ab.getChannelData(c);
      for (let i2 = 0; i2 < len; i2++) pcm[i2] += d[i2] / n;
    }
    const segs = [];
    let pos = 0;
    const seg = segmenter((a, from, to) => segs.push([a, from / 1e3, to / 1e3]), 16e3, () => pos / 16);
    while (pos < pcm.length) {
      const f = pcm.subarray(pos, pos + 1600);
      pos += f.length;
      seg(f);
    }
    say({ state: "start", total: segs.length });
    for (const [k, [a, t, end]] of segs.entries()) {
      const { text } = await fileAsr("asr", { audio: a, model, host, language: "japanese" }, [a.buffer]);
      if (text) await save({ video, line: { ja: text, es: "", t, end, kind: "audio" } });
      say({ state: "progress", done: k + 1, total: segs.length, line: text ? { t, end, text } : null });
    }
    translateLines(video.id);
    say({ state: "done", total: segs.length });
  } catch (x2) {
    say({ state: "error", error: x2.message });
  } finally {
    filing.delete(video.id);
  }
}
async function translateLines(vid) {
  if (translating.has(vid)) return;
  translating.add(vid);
  try {
    const ls = (await linesOf(vid)).filter((l) => !l.es);
    for (let i2 = 0; i2 < ls.length; i2 += 20) {
      const part = ls.slice(i2, i2 + 20), r = await translate(part.map((l) => l.ja));
      for (const [k, l] of part.entries()) if (r[k]) await patch("lines", l.id, (x2) => ({ es: x2.es || r[k] }));
      await new Promise((z) => setTimeout(z, 1500));
    }
  } catch {
  } finally {
    translating.delete(vid);
  }
}
var ops = {
  ping: () => true,
  analyze: (m) => analyze(m.text, m.full),
  translate: (m) => translate(m.texts, m.sl),
  word: (m) => word(m.k),
  search: (m) => search(m.q),
  kanji: (m) => kanjiOf(m.text),
  save,
  ocr,
  lyrics,
  lyricsSearch,
  asrChunk: async (m) => {
    fileTab = m.tabId;
    const a = Float32Array.from(m.audio);
    return (await fileAsr("asr", { audio: a, model: m.model, host: m.host, language: "japanese" }, [a.buffer])).text;
  },
  transcribeFile: (m) => {
    runFile(m);
    return true;
  },
  fetchText: async ({ url }) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Error ${r.status}`);
    return decodeSubs(await r.arrayBuffer());
  },
  jimaku: async ({ key, series, season, episode }) => {
    const ask = async (u) => {
      const r = await fetch("https://jimaku.cc/api/" + u, { headers: { Authorization: key } });
      if (r.status === 401) throw new Error("La clave de Jimaku no es v\xE1lida. Rev\xEDsala en los ajustes.");
      if (!r.ok) throw new Error(`Jimaku respondi\xF3 con error ${r.status}.`);
      return r.json();
    };
    let list = await ask(`entries/search?anime=true&query=${encodeURIComponent(series)}`);
    if (!list.length && /[:：]/.test(series)) list = await ask(`entries/search?anime=true&query=${encodeURIComponent(series.split(/[:：]/)[0])}`);
    const seasonOf = (s) => {
      const m = /(?:season|temporada)\s*(\d+)|(\d+)(?:st|nd|rd|th)\s*season|第\s*(\d+)\s*期|\s(\d)$|\s(II|III|IV)\b/i.exec(s);
      return m ? +(m[1] || m[2] || m[3] || m[4]) || { II: 2, III: 3, IV: 4 }[m[5].toUpperCase()] : 1;
    };
    if (!list.length) return { none: `Jimaku no tiene \xAB${series}\xBB.` };
    const want = season || 1, cands = [...list].sort((x2, y) => (seasonOf([y.name, y.english_name, y.japanese_name].filter(Boolean).join(" ")) === want) - (seasonOf([x2.name, x2.english_name, x2.japanese_name].filter(Boolean).join(" ")) === want)).slice(0, 6);
    const SUB = /\.(srt|vtt|ass|ssa)$/i, best = (fs) => fs.sort((a, b) => /\.srt$/i.test(b.name) - /\.srt$/i.test(a.name))[0];
    let total = 0, packed = false;
    for (const entry2 of cands) {
      let f = best((await ask(`entries/${entry2.id}/files?episode=${episode}`)).filter((x2) => SUB.test(x2.name)));
      if (f) return { id: entry2.id, name: `${entry2.name}: ${f.name}`, text: decodeSubs(await (await fetch(f.url)).arrayBuffer()) };
      const all = await ask(`entries/${entry2.id}/files`);
      total += all.length;
      const subs = all.filter((x2) => SUB.test(x2.name));
      f = best(subs.filter((x2) => episodeOf(x2.name) === episode)) || (subs.length === 1 && episode === 1 ? subs[0] : null);
      if (f) return { id: entry2.id, name: `${entry2.name}: ${f.name}`, text: decodeSubs(await (await fetch(f.url)).arrayBuffer()) };
      for (const z of all.filter((x2) => /\.zip$/i.test(x2.name))) {
        const files = unzipSync(new Uint8Array(await (await fetch(z.url)).arrayBuffer()), { filter: (x2) => SUB.test(x2.name) });
        const hit = Object.keys(files).filter((n) => episodeOf(n.split("/").pop()) === episode).sort((a, b) => /\.srt$/i.test(b) - /\.srt$/i.test(a))[0];
        if (hit) return { id: entry2.id, name: `${entry2.name}: ${hit.split("/").pop()}`, text: decodeSubs(files[hit].slice().buffer) };
      }
      packed ||= all.some((x2) => /\.(rar|7z)$/i.test(x2.name));
    }
    const name = cands[0].name;
    return { id: cands[0].id, none: packed ? `Jimaku tiene \xAB${name}\xBB solo en un archivo .rar o .7z, que no puedo abrir. Desc\xE1rgalo desde jimaku.cc, descompr\xEDmelo y arrastra el cap\xEDtulo ${episode} sobre el video.` : !total ? `Jimaku tiene la ficha de \xAB${name}\xBB, pero todav\xEDa nadie ha subido sus subt\xEDtulos. Mientras tanto, usa la escucha del audio con un servidor SUB.` : `Jimaku tiene \xAB${name}\xBB, pero no encontr\xE9 el cap\xEDtulo ${episode} entre sus ${total} archivos.` };
  },
  jimakuUpload: async ({ key, id, name, text }) => {
    const form = new FormData();
    form.append("file", new Blob([text], { type: "application/x-subrip" }), name);
    const r = await fetch(`https://jimaku.cc/api/entries/${id}/upload`, { method: "POST", headers: { Authorization: key }, body: form });
    if (r.ok) return true;
    const why = await r.text().catch(() => "");
    throw new Error(r.status === 401 ? "La clave de Jimaku no es v\xE1lida o no permite subir." : r.status === 404 || r.status === 405 ? "manual" : `Jimaku respondi\xF3 con error ${r.status}${why ? ": " + why.slice(0, 160) : ""}.`);
  },
  autoUpdate: async () => {
    const dir = await savedFolder();
    if (!dir || !await canWrite(dir, false)) return "noperm";
    await apply(dir);
    return "ok";
  },
  saveAll: async ({ video, lines }) => {
    for (const line of lines) await save({ video, line });
    translateLines(video.id);
    return lines.length;
  },
  // shortcut: los contadores de palabras de la frase vieja no se descuentan; restar si llegan a molestar
  fixLine: async ({ video, old, line }) => {
    await del("lines", `${video.id}|${old}`);
    return save({ video, line });
  },
  tts: ({ text }) => {
    tts?.pause();
    tts = new Audio("https://translate.google.com/translate_tts?" + new URLSearchParams({ ie: "UTF-8", tl: "ja", client: "tw-ob", q: text.slice(0, 190) }));
    return tts.play().then(() => true);
  },
  favGram: async (m) => {
    if (!await get("grammar", m.k)) await put("grammar", { id: m.k, n: 0, vids: {}, first: Date.now(), fav: false });
    return (await patch("grammar", m.k, (g) => ({ fav: !g.fav }))).fav;
  },
  fav: async (m) => (await patch(m.store, m.k, (v) => ({ fav: m.on ?? !v.fav })))?.fav,
  favWord: async (m) => {
    if (!await get("words", m.k)) {
      const e = await word(m.k);
      await put("words", { k: e.k, w: e.w, r: e.r[0], pos: "", lv: e.lv, rank: e.rank, es: e.es, en: e.en, sc: scriptOf(e.w), n: 0, vids: {}, first: Date.now(), last: Date.now(), fav: false, known: false });
      m.k = e.k;
    }
    return (await patch("words", m.k, (v) => ({ fav: !v.fav }))).fav;
  },
  favLine: async (m) => {
    await save({ video: m.video, line: m.line });
    return (await patch("lines", `${m.video.id}|${m.line.ja}`, (v) => ({ fav: !v.fav })))?.fav;
  },
  putCues: (m) => put("cues", { id: m.id, ...m.data }),
  getCues: (m) => get("cues", m.id),
  heard: async (m) => (await linesOf(m.id)).filter((l) => l.kind === "audio").map((l) => ({ t: l.t, end: l.end, text: l.ja, es: l.es })),
  progress: async (m) => {
    await patch("videos", m.id, { pos: m.pos, dur: m.dur });
  },
  asrStart,
  asrStop
};
chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m.to !== "engine" || !Object.hasOwn(ops, m.op)) return;
  Promise.resolve().then(() => ops[m.op](m)).then((ok) => reply({ ok }), (e) => reply({ err: e.message || String(e) }));
  return true;
});
export {
  looksLikeChat,
  mergeLines
};
