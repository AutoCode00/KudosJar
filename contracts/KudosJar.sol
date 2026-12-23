// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title KudosJar: a public jar of thank-yous
/// @notice Notes are short, public and permanent. No tokens, no payments.
/// @dev A "group" is a community tag encoded as bytes32 text ("botchain-hackathon").
///      Group 0 is the global wall: every kudos counts there, tagged or not.
contract KudosJar {
    struct Kudos {
        address from;
        address to;
        uint8 kind;
        string note;
        bytes32 group;
        uint64 at;
        bool hidden;
    }

    uint8 public constant KINDS = 5; // helped, taught, great work, laugh, showed up
    uint256 public constant MAX_NOTE = 280; // bytes
    uint64 public constant COOLDOWN = 24 hours;
    uint256 private constant MAX_PAGE = 100;

    address public curator;

    Kudos[] public kudos;
    mapping(address => uint256[]) public received;
    mapping(address => uint256[]) public sent;
    mapping(address => mapping(address => uint64)) public lastSent;
    mapping(bytes32 => mapping(uint32 => mapping(address => uint32))) public weekCount;

    mapping(address => uint32[5]) private _kindCount;
    mapping(bytes32 => mapping(uint32 => address[])) private _weekPeople;
    mapping(bytes32 => mapping(uint32 => mapping(address => bool))) private _inWeek;
    mapping(bytes32 => uint256[]) private _groupNotes;
    bytes32[] private _groups;

    event Sent(uint256 indexed id, address indexed from, address indexed to, uint8 kind, bytes32 group);
    event Hidden(uint256 indexed id, address indexed by);
    event CuratorChanged(address indexed from, address indexed to);

    error SelfKudos();
    error BadRecipient();
    error BadKind();
    error BadNote();
    error TooSoon(uint64 nextAt);
    error NotAllowed();
    error AlreadyHidden();
    error NoSuchNote();

    constructor() {
        curator = msg.sender;
        emit CuratorChanged(address(0), msg.sender);
    }

    // ---------------------------------------------------------------- writes

    function send(address to, uint8 kind, string calldata note, bytes32 group) external returns (uint256 id) {
        if (to == address(0)) revert BadRecipient();
        if (to == msg.sender) revert SelfKudos();
        if (kind >= KINDS) revert BadKind();
        uint256 len = bytes(note).length;
        if (len == 0 || len > MAX_NOTE) revert BadNote();

        uint64 nowAt = uint64(block.timestamp);
        uint64 last = lastSent[msg.sender][to];
        if (last != 0 && nowAt < last + COOLDOWN) revert TooSoon(last + COOLDOWN);
        lastSent[msg.sender][to] = nowAt;

        id = kudos.length;
        kudos.push(Kudos(msg.sender, to, kind, note, group, nowAt, false));
        received[to].push(id);
        sent[msg.sender].push(id);
        _kindCount[to][kind]++;

        uint32 week = weekOf(nowAt);
        _count(bytes32(0), week, to);
        if (group != bytes32(0)) {
            if (_groupNotes[group].length == 0) _groups.push(group);
            _groupNotes[group].push(id);
            _count(group, week, to);
        }
        emit Sent(id, msg.sender, to, kind, group);
    }

    /// @notice Hide a note you received. It leaves your jar, the walls and the counts.
    function hide(uint256 id) external {
        if (id >= kudos.length) revert NoSuchNote();
        if (kudos[id].to != msg.sender) revert NotAllowed();
        _hide(id);
    }

    /// @notice The curator can hide abusive notes.
    function curatorHide(uint256 id) external {
        if (msg.sender != curator) revert NotAllowed();
        if (id >= kudos.length) revert NoSuchNote();
        _hide(id);
    }

    function setCurator(address next) external {
        if (msg.sender != curator) revert NotAllowed();
        emit CuratorChanged(curator, next);
        curator = next;
    }

    // ----------------------------------------------------------------- views

    function total() external view returns (uint256) {
        return kudos.length;
    }

    function weekOf(uint64 at) public pure returns (uint32) {
        return uint32(at / 7 days);
    }

    /// @notice Visible notes per kind for one person.
    function countsOf(address who) external view returns (uint32[5] memory) {
        return _kindCount[who];
    }

    /// @notice Notes someone received, newest first. `from` is an offset from the newest.
    /// @dev Hidden notes are returned with `hidden = true` and an empty note.
    function receivedOf(address who, uint256 from, uint256 count)
        external view returns (uint256[] memory ids, Kudos[] memory items)
    {
        return _page(received[who], from, count);
    }

    function sentOf(address who, uint256 from, uint256 count)
        external view returns (uint256[] memory ids, Kudos[] memory items)
    {
        return _page(sent[who], from, count);
    }

    /// @notice Newest notes on a wall. Group 0 returns every note.
    function wallOf(bytes32 group, uint256 from, uint256 count)
        external view returns (uint256[] memory ids, Kudos[] memory items)
    {
        if (group != bytes32(0)) return _page(_groupNotes[group], from, count);
        uint256 n = _size(kudos.length, from, count);
        ids = new uint256[](n);
        items = new Kudos[](n);
        for (uint256 i = 0; i < n; i++) {
            ids[i] = kudos.length - 1 - from - i;
            items[i] = _read(ids[i]);
        }
    }

    function receivedCount(address who) external view returns (uint256) {
        return received[who].length;
    }

    /// @notice Everyone thanked on a wall in a week, unsorted (the app sorts).
    function weekTop(bytes32 group, uint32 week)
        external view returns (address[] memory people, uint32[] memory counts)
    {
        people = _weekPeople[group][week];
        counts = new uint32[](people.length);
        for (uint256 i = 0; i < people.length; i++) counts[i] = weekCount[group][week][people[i]];
    }

    /// @notice Community tags, newest first, with how many notes each has had.
    function groupsOf(uint256 from, uint256 count)
        external view returns (bytes32[] memory tags, uint256[] memory notes)
    {
        uint256 n = _size(_groups.length, from, count);
        tags = new bytes32[](n);
        notes = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            tags[i] = _groups[_groups.length - 1 - from - i];
            notes[i] = _groupNotes[tags[i]].length;
        }
    }

    // -------------------------------------------------------------- internal

    function _count(bytes32 group, uint32 week, address to) private {
        if (!_inWeek[group][week][to]) {
            _inWeek[group][week][to] = true;
            _weekPeople[group][week].push(to);
        }
        weekCount[group][week][to]++;
    }

    function _hide(uint256 id) private {
        Kudos storage k = kudos[id];
        if (k.hidden) revert AlreadyHidden();
        k.hidden = true;
        _kindCount[k.to][k.kind]--;
        uint32 week = weekOf(k.at);
        weekCount[bytes32(0)][week][k.to]--;
        if (k.group != bytes32(0)) weekCount[k.group][week][k.to]--;
        emit Hidden(id, msg.sender);
    }

    function _size(uint256 len, uint256 from, uint256 count) private pure returns (uint256) {
        if (from >= len) return 0;
        if (count > MAX_PAGE) count = MAX_PAGE;
        return count < len - from ? count : len - from;
    }

    function _read(uint256 id) private view returns (Kudos memory k) {
        k = kudos[id];
        if (k.hidden) k.note = "";
    }

    function _page(uint256[] storage list, uint256 from, uint256 count)
        private view returns (uint256[] memory ids, Kudos[] memory items)
    {
        uint256 n = _size(list.length, from, count);
        ids = new uint256[](n);
        items = new Kudos[](n);
        for (uint256 i = 0; i < n; i++) {
            ids[i] = list[list.length - 1 - from - i];
            items[i] = _read(ids[i]);
        }
    }
}
